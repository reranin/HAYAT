import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from 'recharts';

export interface RadarPoint {
  subject: string;
  A: number;
  fullMark: number;
  key: string;
}

interface IntentionRadarProps {
  data: RadarPoint[];
}

export default function IntentionRadar({ data }: IntentionRadarProps) {
  return (
    <div className="w-full aspect-square max-w-md mx-auto bg-surface-container-low rounded-xl p-8 flex items-center justify-center overflow-hidden">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="#bfc9c3" strokeWidth={0.5} />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: '#003527', fontSize: 13, fontWeight: 500 }}
          />
          <Radar
            name="Intention"
            dataKey="A"
            stroke="#003527"
            fill="#003527"
            fillOpacity={0.15}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
