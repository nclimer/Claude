'use client'

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { PulseSummary, CHI_DIMENSIONS } from '@/types'
import { formatWeek } from '@/lib/utils'

interface TrendChartProps {
  summaries: PulseSummary[]
}

export default function TrendChart({ summaries }: TrendChartProps) {
  const data = summaries.map(s => ({
    week: formatWeek(s.week_of),
    Overall: parseFloat(s.avg_overall.toFixed(1)),
    Relationship: parseFloat(s.avg_relationship.toFixed(1)),
    Strategic: parseFloat(s.avg_strategic.toFixed(1)),
    Delivery: parseFloat(s.avg_delivery.toFixed(1)),
    Creative: parseFloat(s.avg_creative.toFixed(1)),
    Team: parseFloat(s.avg_team.toFixed(1)),
    Value: parseFloat(s.avg_value.toFixed(1)),
  }))

  const lines = [
    { key: 'Overall', color: '#ffffff' },
    ...CHI_DIMENSIONS.map(d => ({
      key: d.label.split(' ')[0],
      color: d.color,
    })),
  ]

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis
          dataKey="week"
          tick={{ fill: '#6b7280', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          domain={[1, 10]}
          tick={{ fill: '#6b7280', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={{ backgroundColor: '#111827', border: '1px solid #1f2937', borderRadius: 8 }}
          labelStyle={{ color: '#9ca3af', fontSize: 12 }}
          itemStyle={{ fontSize: 12 }}
        />
        {lines.map(({ key, color }) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={color}
            strokeWidth={key === 'Overall' ? 2.5 : 1.5}
            dot={false}
            strokeOpacity={key === 'Overall' ? 1 : 0.6}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
