import { useEffect } from "react";
import { Link } from "react-router-dom";
import carsaLogo from "../assets/carsa.png";

const BRAND = "#FEA14C";
const DARK = "#2F4858";
const DARK_RGB = "47,72,88";

type Section = {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: { term: string; text: string }[];
};

const SECTIONS: Section[] = [
  {
    id: "who-we-are",
    title: "Who operates CarSa",
    paragraphs: [
      "CarSa Vehicle Service connects vehicle owners and garages through its mobile app and website.",
      "Legal operator: [confirm the full legal name and address before publishing].",
    ],
  },
  {
    id: "information-we-collect",
    title: "What information we collect and why",
    items: [
      { term: "Accounts and contact details", text: "We use your name, email, phone number and, where provided, date of birth and gender to create and manage your account. A garage can supply your details when it registers a vehicle for you. We store a password hash on the server and use account email to verify addresses and send password reset links." },
      { term: "Vehicles and services", text: "We use license plates, vehicle specifications, ownership and transfer records, service dates, mileage, products used, notes and costs to link vehicles to owners, maintain service history and send reminders." },
      { term: "Garage registration", text: "We collect business details such as the garage name, location and registration or tax number, as well as uploaded documents. Garage registration can require a copy of the owner’s national ID or passport. We use these details to review and approve garage accounts." },
      { term: "Notifications", text: "If push notifications are enabled, CarSa registers a device push token and platform with your account so it can send service and vehicle updates. You can turn off notifications in your device settings." },
      { term: "Payments", text: "For mobile money payments, we use the payment phone number, amount, status and transaction reference to collect payments and record the result." },
      { term: "Referrals and payouts", text: "CarSa uses referral codes and linked garage records to attribute referrals and calculate commissions. Resellers requesting payouts can provide the payment method, account holder name, bank or mobile money account number, bank name and an optional note. On Android, the app can read a referral code passed through Google Play Install Referrer." },
      { term: "Remembered sign-in", text: "CarSa can remember an email address on the device or in the browser. The web app also stores sign-in information in browser storage." },
    ],
  },
  {
    id: "biometrics",
    title: "Face ID and fingerprint sign-in",
    paragraphs: [
      "Biometric sign-in is optional. Your phone checks your face or fingerprint using its own biometric system. CarSa does not receive or send your biometric measurements or templates.",
      "If you enable this feature, the app stores your CarSa password in biometric-protected storage on the device. After your phone verifies you, the app uses the saved password to sign in to CarSa’s server. You can turn off this feature in the app’s settings.",
    ],
  },
  {
    id: "sharing",
    title: "Who receives information",
    items: [
      { term: "Garages and CarSa administrators", text: "Garages use owner contact, vehicle and service information for registration and servicing. CarSa administrators review garage information and uploaded documents, and manage accounts and records." },
      { term: "TransPip Payments", text: "CarSa sends payment details such as the amount and mobile money phone number to process payments, along with the owner’s name and email when available." },
      { term: "Google Firebase Cloud Messaging", text: "CarSa uses Firebase Cloud Messaging to deliver push notifications using device push tokens and notification content." },
      { term: "Email delivery", text: "CarSa uses a configured mail provider to deliver verification messages, password reset links and other account emails." },
    ],
  },
  {
    id: "retention",
    title: "How long information is kept",
    paragraphs: [
      "[Confirm how long CarSa retains accounts, service and financial records, identity documents, logs, and backups before publishing.]",
      "The app’s account deletion feature removes the account and applicable linked database records. The deletion code does not establish when uploaded files or backups are removed. Reseller accounts with earnings or payout records can be deactivated while those records are kept.",
    ],
  },
  {
    id: "your-rights",
    title: "Access, correction and deletion",
    paragraphs: [
      "You can view your profile and vehicle or service records in the app. To request a copy of your personal information, correct a record, or ask for deletion, use the privacy contact below. Where available for your account, you can also use Delete account in the app’s settings.",
    ],
  },
];

export default function PrivacyPolicy() {
  useEffect(() => {
    document.title = "Privacy Policy · CarSa";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "#F7F8FA" }}>
      <header style={{ background: DARK }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <Link to="/" aria-label="Go to homepage">
            <img src={carsaLogo} alt="CarSa" style={{ height: 36, width: "auto", objectFit: "contain" }} />
          </Link>
          <Link
            to="/"
            className="text-xs font-bold uppercase"
            style={{ fontFamily: "'Courier New', monospace", color: BRAND, letterSpacing: "0.18em", textDecoration: "none" }}
          >
            Back to home
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div
          className="mb-3 text-xs font-bold uppercase"
          style={{ fontFamily: "'Courier New', monospace", color: BRAND, letterSpacing: "0.28em" }}
        >
          Draft for review
        </div>
        <h1
          className="text-4xl sm:text-5xl font-black uppercase leading-tight"
          style={{ fontFamily: "'Impact', 'Arial Black', sans-serif", color: DARK, letterSpacing: "-0.01em" }}
        >
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm" style={{ color: `rgba(${DARK_RGB},0.65)` }}>
          Effective date: [confirm before publishing]
        </p>

        <nav
          aria-label="On this page"
          className="mt-8 p-5 rounded-lg border bg-white"
          style={{ borderColor: `rgba(${DARK_RGB},0.12)` }}
        >
          <div className="text-xs font-bold uppercase mb-3" style={{ color: `rgba(${DARK_RGB},0.6)`, letterSpacing: "0.14em" }}>
            On this page
          </div>
          <ol className="grid gap-2 sm:grid-cols-2 text-sm list-decimal list-inside" style={{ color: DARK }}>
            {[...SECTIONS, { id: "contact", title: "Contact us" }].map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="hover:underline" style={{ color: DARK }}>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {SECTIONS.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-6">
              <h2 className="text-xl font-bold" style={{ color: DARK }}>
                <span style={{ color: BRAND }}>{index + 1}.</span> {section.title}
              </h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-[15px] leading-7" style={{ color: `rgba(${DARK_RGB},0.85)` }}>
                  {paragraph}
                </p>
              ))}
              {section.items && (
                <ul className="mt-3 space-y-2 text-[15px] leading-7 list-disc pl-5" style={{ color: `rgba(${DARK_RGB},0.85)` }}>
                  {section.items.map((item) => (
                    <li key={item.term || item.text}>
                      {item.term && <strong style={{ color: DARK }}>{item.term}: </strong>}
                      {item.text}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <section id="contact" className="scroll-mt-6">
            <h2 className="text-xl font-bold" style={{ color: DARK }}>
              <span style={{ color: BRAND }}>{SECTIONS.length + 1}.</span> Contact us
            </h2>
            <p className="mt-3 text-[15px] leading-7" style={{ color: `rgba(${DARK_RGB},0.85)` }}>
              If you have questions about this policy or want to make a privacy request, contact us:
            </p>
            <p className="mt-3 text-[15px] leading-7" style={{ color: DARK }}>
              [Confirm the email address or other contact for privacy requests before publishing.]
            </p>
          </section>
        </div>
      </main>

      <footer style={{ background: DARK }}>
        <div
          className="max-w-4xl mx-auto px-4 sm:px-6 py-6 text-xs uppercase"
          style={{ fontFamily: "'Courier New', monospace", color: "rgba(255,255,255,0.62)", letterSpacing: "0.14em" }}
        >
          © {new Date().getFullYear()} CarSa. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
