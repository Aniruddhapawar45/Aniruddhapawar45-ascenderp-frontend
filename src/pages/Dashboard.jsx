import { useEffect, useMemo, useState } from 'react';
import { Users2, Boxes, Receipt, Wallet, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import Topbar from '../components/Topbar';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import { getDashboardSummary } from '../api/dashboard';
import { getSales } from '../api/sales';
import { getLowStock } from '../api/inventory';
import { useToast } from '../context/ToastContext';

function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
}

function buildMonthlyRevenue(sales) {
  const buckets = {};
  sales.forEach((sale) => {
    if (!sale.saleDate) return;
    const key = sale.saleDate.slice(0, 7); // YYYY-MM
    buckets[key] = (buckets[key] || 0) + Number(sale.totalAmount || 0);
  });
  return Object.entries(buckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([key, total]) => {
      const [, month] = key.split('-');
      const label = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(month)];
      return { month: label, total };
    });
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [summaryData, sales, low] = await Promise.all([
          getDashboardSummary(),
          getSales().catch(() => []),
          getLowStock().catch(() => []),
        ]);
        if (cancelled) return;
        setSummary(summaryData);
        setChartData(buildMonthlyRevenue(sales));
        setLowStock(low);
      } catch (err) {
        if (!cancelled) toast.error('Could not load dashboard data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasChartData = useMemo(() => chartData.some((d) => d.total > 0), [chartData]);

  return (
    <>
      <Topbar title="Dashboard" subtitle="A snapshot of customers, stock, and sales." />
      <div className="content">
        {loading ? (
          <div className="page-loading"><span className="spinner" /></div>
        ) : (
          <>
            <div className="stat-grid">
              <StatCard icon={Users2} label="Total Employees" value={summary?.totalEmployees ?? 0} />
              <StatCard icon={Boxes} label="Total Products" value={summary?.totalProducts ?? 0} />
              <StatCard icon={Receipt} label="Total Sales" value={summary?.totalSales ?? 0} />
              <StatCard icon={Wallet} label="Total Revenue" value={formatCurrency(summary?.totalRevenue)} />
            </div>

            <div className="panel-grid">
              <div className="card">
                <div className="panel-header">
                  <div>
                    <h3>Revenue, last 6 months</h3>
                    <div className="panel-header-sub">Computed from recorded sales</div>
                  </div>
                </div>
                <div style={{ padding: '18px 12px 8px' }}>
                  {hasChartData ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={chartData} margin={{ left: 4, right: 12 }}>
                        <CartesianGrid stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={48} />
                        <Tooltip
                          formatter={(value) => formatCurrency(value)}
                          contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 13 }}
                        />
                        <Bar dataKey="total" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={42} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState icon={Receipt} title="No sales recorded yet" message="Revenue will chart here once sales are added." />
                  )}
                </div>
              </div>

              <div className="card">
                <div className="panel-header">
                  <div>
                    <h3>Low stock alerts</h3>
                    <div className="panel-header-sub">Products that need reordering</div>
                  </div>
                </div>
                <div style={{ padding: lowStock.length ? '8px 0' : '0' }}>
                  {lowStock.length === 0 ? (
                    <EmptyState icon={AlertTriangle} title="Stock levels look fine" message="No products are currently flagged as low." />
                  ) : (
                    <table>
                      <tbody>
                        {lowStock.slice(0, 8).map((item) => (
                          <tr key={item.id}>
                            <td className="cell-strong">{item.productName}</td>
                            <td style={{ textAlign: 'right' }}>
                              <span className="badge badge-warn">{item.quantity} left</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
