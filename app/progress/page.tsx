'use client';

import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getGroups, getGroupMembers, getVisits } from '@/lib/db';
import { Group, ProjectStatus } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface ProgressRow {
  group: Group;
  memberCount: number;
  totalVisits: number;
  lastVisit?: string;
  status: ProjectStatus;
}

function getBarColor(visits: number): string {
  if (visits === 0) return '#94a3b8';
  if (visits <= 2) return '#f59e0b';
  return '#22c55e';
}

export default function ProgressPage() {
  const [rows, setRows] = useState<ProgressRow[]>([]);

  useEffect(() => {
    const groups = getGroups();
    const allVisits = getVisits();
    const data: ProgressRow[] = groups.map(g => {
      const members = getGroupMembers(g.id);
      const visits = allVisits.filter(v => v.group_id === g.id).sort(
        (a, b) => new Date(b.visited_at).getTime() - new Date(a.visited_at).getTime()
      );
      return {
        group: g,
        memberCount: members.length,
        totalVisits: visits.length,
        lastVisit: visits[0]?.visited_at,
        status: g.status || (visits.length === 0 ? 'Not started' : 'In progress'),
      };
    });
    // The report is derived once from local browser records after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(data);
  }, []);

  const chartData = rows.map(r => ({
    name: r.group.group_name,
    visits: r.totalVisits,
    color: getBarColor(r.totalVisits),
  }));

  function handleExport() {
    const exportData = rows.map(r => ({
      'Group Name': r.group.group_name,
      'Project Title': r.group.project_title,
      'Members': r.memberCount,
      'Total Visits': r.totalVisits,
      'Last Visit': r.lastVisit ? formatDate(r.lastVisit) : 'Never',
      'Status': r.status,
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Progress');
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    saveAs(new Blob([buf], { type: 'application/octet-stream' }), 'project-progress.xlsx');
  }

  const statusColors: Record<ProgressRow['status'], string> = {
    'Completed': 'bg-green-100 text-green-700',
    'In progress': 'bg-blue-100 text-blue-700',
    'Needs attention': 'bg-amber-100 text-amber-700',
    'Not started': 'bg-gray-100 text-gray-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Progress Overview</h1>
          <p className="text-gray-500 text-sm mt-1">Track visit progress across all groups</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={handleExport}>
          <Download size={16} />
          Export to Excel
        </Button>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Visits per Group</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-center text-gray-400 py-10">No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 30, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  allowDecimals={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
                  formatter={(value) => [`${value} visit${Number(value) !== 1 ? 's' : ''}`, 'Visits']}
                />
                <Bar dataKey="visits" radius={[4, 4, 0, 0]} maxBarSize={60}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}

          {/* Legend */}
          <div className="flex gap-5 justify-center mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" /> 0 visits</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-400 inline-block" /> 1–2 visits</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-500 inline-block" /> 3+ visits</span>
          </div>
        </CardContent>
      </Card>

      {/* Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary Table</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Group</TableHead>
                  <TableHead>Project Title</TableHead>
                  <TableHead className="text-center">Members</TableHead>
                  <TableHead className="text-center">Total Visits</TableHead>
                  <TableHead>Last Visit</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-gray-400">
                      No groups yet.
                    </TableCell>
                  </TableRow>
                )}
                {rows.map(r => (
                  <TableRow key={r.group.id}>
                    <TableCell className="font-medium">{r.group.group_name}</TableCell>
                    <TableCell className="text-gray-500">{r.group.project_title}</TableCell>
                    <TableCell className="text-center">{r.memberCount}</TableCell>
                    <TableCell className="text-center font-semibold">{r.totalVisits}</TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {r.lastVisit ? formatDate(r.lastVisit) : 'Never'}
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusColors[r.status]}`}>
                        {r.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}





