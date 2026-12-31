import type { Metadata } from 'next';

//pages under /user show one visitor's own data, so keep them out of search results
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return children;
}
