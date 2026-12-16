/** A template remounts on every navigation, so each page settles in with a short rise. The animation is off for reduced motion. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>
}
