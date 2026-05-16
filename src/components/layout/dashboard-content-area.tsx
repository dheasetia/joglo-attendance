type DashboardContentAreaProps = {
  children: React.ReactNode;
  className?: string;
};

export function DashboardContentArea({ children, className }: DashboardContentAreaProps) {
  return (
    <main className={`flex-1 bg-slate-50 p-4 dark:bg-slate-950 sm:p-6 ${className || ""}`}>
      {children}
    </main>
  );
}
