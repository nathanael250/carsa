import { useEffect } from "react";
import { Link } from "react-router-dom";
import carsaLogo from "../assets/carsa.png";
import { PUBLIC_CONTACT } from "../utils/publicContact";

export default function Support() {
  useEffect(() => {
    document.title = "Support · CarSa";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#2F4858]">
      <header className="bg-[#2F4858]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-5 sm:px-6">
          <Link to="/" aria-label="Go to homepage">
            <img src={carsaLogo} alt="CarSa" className="h-9 w-auto object-contain" />
          </Link>
          <Link to="/" className="font-mono text-xs font-bold uppercase tracking-widest text-[#FEA14C]">
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1
          className="text-4xl font-black uppercase leading-tight sm:text-5xl"
          style={{ fontFamily: "'Impact', 'Arial Black', sans-serif" }}
        >
          CarSa Support
        </h1>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <section className="rounded-lg border border-[#2F4858]/15 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold">Contact us</h2>
            <dl className="mt-4 space-y-3">
              {PUBLIC_CONTACT.filter(({ href }) => href).map(({ label, href, value }) => (
                <div key={label}>
                  <dt className="text-sm font-semibold">{label}</dt>
                  <dd><a href={href} className="underline underline-offset-4">{value}</a></dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm leading-6">
              Describe what happened and include any error message. Keep passwords, reset links,
              and copies of identity documents private.
            </p>
          </section>
          <section className="rounded-lg border border-[#2F4858]/15 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold">Account and garage help</h2>
            <ul className="mt-4 space-y-3">
              <li><Link to="/forgot-password" className="underline underline-offset-4">Reset your password</Link></li>
              <li><Link to="/register-garage-admin" className="underline underline-offset-4">Register a garage</Link></li>
              <li><Link to="/privacy" className="underline underline-offset-4">Read the Privacy Policy</Link></li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
