import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

const formatVND = (n) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(n);

const mockRevenueData = [
    { month: "Tháng 10", value: 450000000 },
    { month: "Tháng 11", value: 620000000 },
    { month: "Tháng 12", value: 780000000 },
    { month: "Tháng 1", value: 920000000 },
    { month: "Tháng 2", value: 680000000 },
    { month: "Tháng 3", value: 850000000 },
];

const RevenueChart = ({ data = mockRevenueData }) => {
    return (
        <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
                <BarChart
                    data={data}
                    margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
                >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(value) => `${(value / 1000000000).toFixed(1)} tỷ`} />
                    <Tooltip formatter={(value) => formatVND(value)} />
                    <Bar
                        dataKey="value"
                        fill="#ff6b35"
                        radius={[6, 6, 0, 0]}
                        barSize={36}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default RevenueChart;