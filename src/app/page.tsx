export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section
        className="border-border bg-surface-1 w-full max-w-2xl rounded-2xl border p-8 sm:p-12"
        aria-labelledby="foundation-title"
      >
        <p className="text-accent text-sm font-medium tracking-[0.2em] uppercase">
          Morpho Etherlink Earn
        </p>
        <h1
          id="foundation-title"
          className="text-primary mt-4 text-4xl font-semibold tracking-tight sm:text-5xl"
        >
          Atlas
        </h1>
        <p className="text-primary mt-8 text-xl font-medium">
          Foundation ready.
        </p>
        <p className="text-secondary mt-3 max-w-xl leading-7">
          The application shell is installed. No wallet connection or protocol
          transaction is active yet.
        </p>
      </section>
    </main>
  );
}
