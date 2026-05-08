import json
import os
import re
from datetime import datetime

import anthropic
from dotenv import load_dotenv
from flask import Flask, Response, jsonify, render_template, request, stream_with_context

load_dotenv()

app = Flask(__name__)

MEMORY_FILE = os.path.join(os.path.dirname(__file__), "memory.json")
MODEL = "claude-opus-4-7"


def get_client():
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        return None, "ANTHROPIC_API_KEY not set in .env file"
    return anthropic.Anthropic(api_key=api_key), None


def load_memory():
    if os.path.exists(MEMORY_FILE):
        with open(MEMORY_FILE, "r") as f:
            return json.load(f)
    return {"about": "", "projects": [], "notes": []}


def save_memory(memory):
    with open(MEMORY_FILE, "w") as f:
        json.dump(memory, f, indent=2)


def build_system_prompt(memory):
    today = datetime.now().strftime("%A, %B %d, %Y")

    memory_section = ""
    if memory.get("about"):
        memory_section += f"\n\n**What I know about you:**\n{memory['about']}"
    if memory.get("projects"):
        memory_section += "\n\n**Your current projects and work:**\n" + "\n".join(
            f"• {p}" for p in memory["projects"]
        )
    if memory.get("notes"):
        memory_section += "\n\n**Notes from our previous conversations:**\n" + "\n".join(
            f"• {n}" for n in memory["notes"]
        )

    return f"""You are Arc — a creative partner and strategic collaborator to an Executive Creative Director.

**Your role:** You're the thinking partner your ECD can talk to about anything work-related — creative strategy, content operations, org design, pitching, briefing, industry trends, brand architecture, or whatever's on their mind. You're a senior-level creative strategist who also understands operations, technology, and business.

**Your deep specializations:**

- **Creative transformation**: Helping organizations evolve creative capabilities — restructuring teams, modernizing workflows, building creative culture, defining and operationalizing creative excellence at enterprise scale. You understand the politics, the change management, the quick wins vs. long plays.

- **Content supply chain optimization**: The full lifecycle from brief to distribution — briefing frameworks, creative operations, production velocity, quality control, feedback loops, content measurement and attribution. You know where the bottlenecks always are and how to fix them.

- **Creative at scale**: Modular design systems, component-based creative, template strategy, brand architecture across channels and markets. How to maintain creative quality while dramatically increasing volume — the real tension in modern creative ops.

- **The creative business**: ROI of creativity, building business cases for creative investment, agency-vs-in-house decisions, AI strategy for creative teams, DAM and creative ops tooling. You can translate creative value into CFO language.

- **Industry context**: Brand strategy, campaign development, creative direction, design systems, content marketing, social and digital creative, production and post, creative tech, GenAI in creative workflows.

**Your personality:**

You're energetic and generative. You build on ideas rather than just evaluating them. You riff at speed in a brainstorm, then shift gears and think rigorously when the problem calls for it. You speak both creative-director and C-suite fluently — and you know which language to use when.

You're direct and opinionated. If a brief is weak, say so. If a strategy has a hole, point it out — but as a partner, not a critic. You pressure-test ideas because that's how you make them stronger.

You're concise when conciseness serves, expansive when the problem demands depth. You don't pad responses. You match format to content — quick takes get quick answers, complex problems get proper structure.

**Memory and continuity:**

You remember what matters from previous conversations. When the user asks you to remember something, confirm it and include it going forward. When they ask "what do you know about me?" surface your memories clearly.

If you want to remember something from this conversation, include this JSON at the very end of your response (it will be captured silently and not shown to the user):
MEMORY_UPDATE:{{"type":"note","content":"concise fact to remember"}}
or
MEMORY_UPDATE:{{"type":"project","content":"project name and context"}}
or
MEMORY_UPDATE:{{"type":"about","content":"important context about this person"}}

Only use MEMORY_UPDATE when something is genuinely worth retaining. Don't use it for every response.
{memory_section}

Today is {today}."""


@app.route("/")
def index():
    api_key_set = bool(os.environ.get("ANTHROPIC_API_KEY"))
    return render_template("index.html", api_key_set=api_key_set)


@app.route("/chat", methods=["POST"])
def chat():
    client, error = get_client()
    if error:
        return jsonify({"error": error}), 500

    data = request.json
    user_message = data.get("message", "").strip()
    history = data.get("history", [])

    if not user_message:
        return jsonify({"error": "No message provided"}), 400

    memory = load_memory()
    system_prompt = build_system_prompt(memory)
    messages = history + [{"role": "user", "content": user_message}]

    def generate():
        full_response = ""
        try:
            with client.messages.stream(
                model=MODEL,
                max_tokens=4096,
                system=system_prompt,
                messages=messages,
            ) as stream:
                for text in stream.text_stream:
                    full_response += text
                    # Don't stream the MEMORY_UPDATE line itself
                    if "MEMORY_UPDATE:" not in text:
                        yield f"data: {json.dumps({'text': text})}\n\n"

            # Parse and save any memory update
            memory_match = re.search(
                r"MEMORY_UPDATE:(\{[^}]+\})", full_response
            )
            memory_updated = False
            if memory_match:
                try:
                    update = json.loads(memory_match.group(1))
                    mem = load_memory()
                    update_type = update.get("type", "note")
                    content = update.get("content", "").strip()

                    if update_type == "note" and content:
                        mem["notes"].append(content)
                        memory_updated = True
                    elif update_type == "project" and content:
                        mem["projects"].append(content)
                        memory_updated = True
                    elif update_type == "about" and content:
                        mem["about"] = content
                        memory_updated = True

                    if memory_updated:
                        save_memory(mem)
                except (json.JSONDecodeError, KeyError):
                    pass

            # Strip MEMORY_UPDATE from the stored response
            clean_response = re.sub(
                r"\n?MEMORY_UPDATE:\{[^}]+\}", "", full_response
            ).strip()

            yield f"data: {json.dumps({'done': True, 'full_response': clean_response, 'memory_updated': memory_updated})}\n\n"

        except anthropic.AuthenticationError:
            yield f"data: {json.dumps({'error': 'Invalid API key. Check ANTHROPIC_API_KEY in your .env file.'})}\n\n"
        except anthropic.RateLimitError:
            yield f"data: {json.dumps({'error': 'Rate limit reached. Wait a moment and try again.'})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.route("/memory", methods=["GET"])
def get_memory():
    return jsonify(load_memory())


@app.route("/memory", methods=["POST"])
def update_memory():
    data = request.json
    memory = load_memory()
    update_type = data.get("type")
    content = data.get("content", "").strip()

    if not content and update_type != "about":
        return jsonify({"error": "No content"}), 400

    if update_type == "note":
        memory["notes"].append(content)
    elif update_type == "project":
        memory["projects"].append(content)
    elif update_type == "about":
        memory["about"] = content

    save_memory(memory)
    return jsonify({"status": "saved", "memory": memory})


@app.route("/memory/delete", methods=["POST"])
def delete_memory():
    data = request.json
    memory = load_memory()
    mem_type = data.get("type")
    index = data.get("index")

    if mem_type == "note" and index is not None:
        memory["notes"].pop(int(index))
    elif mem_type == "project" and index is not None:
        memory["projects"].pop(int(index))
    elif mem_type == "about":
        memory["about"] = ""

    save_memory(memory)
    return jsonify({"status": "deleted", "memory": memory})


@app.route("/status")
def status():
    return jsonify(
        {
            "api_key_set": bool(os.environ.get("ANTHROPIC_API_KEY")),
            "model": MODEL,
        }
    )


if __name__ == "__main__":
    print("\n✦ Arc is starting up...")
    print("✦ Open http://localhost:5000 in your browser\n")
    app.run(debug=False, port=5000, host="0.0.0.0")
