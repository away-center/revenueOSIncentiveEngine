import './globals.css';

export const metadata = {
  title: 'Revenue OS Incentive Engine',
  description: 'Revenue OS incentive management app backed by Supabase',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
