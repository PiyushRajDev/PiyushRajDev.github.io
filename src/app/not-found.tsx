import Link from "next/link";

export default function NotFound() {
  return (
    <main className="missing">
      <h1>This line is dead.</h1>
      <p>
        There is no page at this address. <Link href="/">Go to the home page</Link>
      </p>
    </main>
  );
}
