// 復旧コードは、この画面でしか表示できない（006 FR-010）
export function RecoveryCodePanel({
  recoveryCode,
  children,
}: {
  recoveryCode: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-base font-bold text-foreground">復旧コードを控えてください</h2>
      <p
        data-testid="recovery-code"
        className="rounded-lg bg-background p-3 text-center font-mono text-lg font-bold text-foreground"
      >
        {recoveryCode}
      </p>
      <p className="text-sm text-muted">
        パスワードを忘れたときに必要です。このコードは二度と表示されません。パスワードとコードの両方をなくすと、アカウントに戻れません。
      </p>
      {children}
    </div>
  );
}
