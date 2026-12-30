export function AuthHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h1 className="text-2xl font-bold text-balance">{title}</h1>
      {children && <p className="text-sm text-balance text-muted-foreground">{children}</p>}
    </div>
  );
}
