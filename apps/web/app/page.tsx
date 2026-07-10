import { api } from "~/trpc/server";

export default async function Home() {
  const { status } = await api.health.getHealth.query();
  const forms = await api.forms.list.query();

  return (
    <main className="min-h-screen min-w-screen flex justify-center items-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">Schema Forms</h1>
        <h2>Server Status: {status}</h2>
        <div>
          {forms.map((form) => (
            <div key={form.id}>
              <h2>{form.title}</h2>
              <p>{form.description}</p>
              <span>{form.status}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
