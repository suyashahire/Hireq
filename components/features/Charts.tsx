'use client';

import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BarChart3, PieChart as PieChartIcon, TrendingUp } from 'lucide-react';

function useDarkMode() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const check = () => setIsDark(html.classList.contains('dark'));
    check();
    const observer = new MutationObserver(check);
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return isDark;
}

function EmptyChartState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[280px] text-[#787570] dark:text-[#9F9F9F] gap-2.5">
      <div className="w-10 h-10 rounded-xl bg-[#EDEAE5] dark:bg-[#2F2F31] border border-[#EBE8E1] dark:border-[#363636] flex items-center justify-center text-[#787570] dark:text-[#9F9F9F]">
        <Icon className="h-5 w-5 opacity-60" />
      </div>
      <p className="text-xs font-medium">{message}</p>
    </div>
  );
}

interface SkillsChartProps {
  data: { skill: string; count: number }[];
}

export function SkillsDistributionChart({ data }: SkillsChartProps) {
  const isDark = useDarkMode();

  if (!data || data.length === 0) {
    return <EmptyChartState icon={BarChart3} message="No skills telemetry available" />;
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.4} stroke={isDark ? '#2C2C2E' : '#EBE8E1'} />
        <XAxis 
          dataKey="skill" 
          tick={{ fill: isDark ? '#9F9F9F' : '#787570', fontSize: 11, fontFamily: 'monospace' }} 
          axisLine={{ stroke: isDark ? '#363636' : '#EBE8E1' }} 
        />
        <YAxis 
          tick={{ fill: isDark ? '#9F9F9F' : '#787570', fontSize: 11, fontFamily: 'monospace' }} 
          axisLine={{ stroke: isDark ? '#363636' : '#EBE8E1' }} 
        />
        <Tooltip
          contentStyle={{
            backgroundColor: isDark ? '#262626' : '#FCFBF9',
            border: `1px solid ${isDark ? '#363636' : '#EBE8E1'}`,
            borderRadius: '12px',
            color: isDark ? '#EDEDED' : '#1A1915',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            fontSize: '12px',
            fontFamily: 'monospace',
          }}
        />
        <Legend wrapperStyle={{ color: isDark ? '#9F9F9F' : '#787570', fontSize: '11px' }} />
        <Bar dataKey="count" fill={isDark ? '#EDEDED' : '#18181B'} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

interface ScoreDistributionProps {
  data: { range: string; count: number }[];
}

export function ScoreDistributionChart({ data }: ScoreDistributionProps) {
  const isDark = useDarkMode();
  
  const COLORS = ['#E11D48', '#D97706', isDark ? '#A1A1AA' : '#52525B', '#059669'];
  
  const filteredData = data.filter(item => item.count > 0);
  
  const colorMap: { [key: string]: string } = {
    '0-44': '#E11D48',
    '45-59': '#D97706', 
    '60-74': isDark ? '#A1A1AA' : '#52525B',
    '75-100': '#059669'
  };

  const total = data.reduce((sum, item) => sum + item.count, 0);

  const renderCustomLabel = (props: any) => {
    const { cx = 0, cy = 0, midAngle = 0, outerRadius = 0, range = '', count = 0 } = props;
    const RADIAN = Math.PI / 180;
    const radius = outerRadius + 26;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    const percent = total > 0 ? ((count / total) * 100).toFixed(0) : 0;

    return (
      <text
        x={x}
        y={y}
        fill={isDark ? '#E4E4E7' : (colorMap[range] || '#18181B')}
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        fontSize={11}
        fontFamily="monospace"
        fontWeight={600}
      >
        {`${range}: ${percent}%`}
      </text>
    );
  };

  if (filteredData.length === 0) {
    return <EmptyChartState icon={PieChartIcon} message="No distribution metrics available" />;
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={filteredData}
          cx="50%"
          cy="50%"
          labelLine={true}
          label={renderCustomLabel}
          outerRadius={75}
          fill="#18181B"
          dataKey="count"
          nameKey="range"
        >
          {filteredData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colorMap[entry.range] || COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip 
          formatter={(value: any) => {
            const numVal = typeof value === 'number' ? value : Number(value) || 0;
            const percent = total > 0 ? ((numVal / total) * 100).toFixed(1) : 0;
            return [`${numVal} candidates (${percent}%)`, 'Count'];
          }}
          contentStyle={{
            backgroundColor: isDark ? '#262626' : '#FCFBF9',
            border: `1px solid ${isDark ? '#363636' : '#EBE8E1'}`,
            borderRadius: '12px',
            color: isDark ? '#EDEDED' : '#1A1915',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            fontSize: '12px',
            fontFamily: 'monospace',
          }}
        />
        <Legend 
          formatter={(value) => {
            const item = data.find(d => d.range === value);
            const percent = total > 0 && item ? ((item.count / total) * 100).toFixed(0) : 0;
            return `${value}: ${percent}%`;
          }}
          wrapperStyle={{ color: isDark ? '#9F9F9F' : '#787570', fontSize: '11px', fontFamily: 'monospace' }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

interface PerformanceTrendProps {
  data: { name: string; score: number }[];
}

export function PerformanceTrendChart({ data }: PerformanceTrendProps) {
  const isDark = useDarkMode();

  if (!data || data.length === 0) {
    return <EmptyChartState icon={TrendingUp} message="No trend telemetry available" />;
  }

  const getBarColor = (score: number) => {
    if (score >= 75) return '#059669'; // muted emerald
    if (score >= 60) return isDark ? '#EDEDED' : '#1A1915'; // graphite / white
    if (score >= 45) return '#D97706'; // amber
    return '#E11D48'; // rose
  };

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} barCategoryGap="20%">
        <CartesianGrid strokeDasharray="3 3" opacity={0.4} stroke={isDark ? '#2C2C2E' : '#EBE8E1'} />
        <XAxis 
          dataKey="name" 
          tick={{ fill: isDark ? '#9F9F9F' : '#787570', fontSize: 11, fontFamily: 'monospace' }}
          axisLine={{ stroke: isDark ? '#363636' : '#EBE8E1' }}
        />
        <YAxis 
          domain={[0, 100]}
          tick={{ fill: isDark ? '#9F9F9F' : '#787570', fontSize: 11, fontFamily: 'monospace' }}
          axisLine={{ stroke: isDark ? '#363636' : '#EBE8E1' }}
        />
        <Tooltip 
          formatter={(value: any) => [`${value}%`, 'Match Score']}
          contentStyle={{ 
            backgroundColor: isDark ? '#262626' : '#FCFBF9', 
            border: `1px solid ${isDark ? '#363636' : '#EBE8E1'}`,
            borderRadius: '12px',
            color: isDark ? '#EDEDED' : '#1A1915',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            fontSize: '12px',
            fontFamily: 'monospace',
          }}
        />
        <Legend wrapperStyle={{ color: isDark ? '#9F9F9F' : '#787570', fontSize: '11px', fontFamily: 'monospace' }} />
        <Bar 
          dataKey="score" 
          name="Match Score"
          radius={[4, 4, 0, 0]}
          fill={isDark ? '#EDEDED' : '#1A1915'}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={getBarColor(entry.score)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
