import { TopBar, BottomNav, MobileComposeFab, SafetyRibbon } from '@/components/nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <TopBar />
      <SafetyRibbon />
      <main className="container max-w-2xl py-6 md:py-10">{children}</main>
      <BottomNav />
      <MobileComposeFab />
    </div>
  );
}
