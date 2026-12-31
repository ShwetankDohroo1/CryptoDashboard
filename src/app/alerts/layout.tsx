import type { Metadata } from 'next';

//alerts belong to one visitor, so keep the page out of search results
export const metadata: Metadata = {
  title: 'Your Alerts',
  robots: { index: false, follow: false },
};

export default function AlertsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
