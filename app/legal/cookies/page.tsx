import Image from "next/image";
import Link from "next/link";
import BackButton from "@/app/components/BackButton";
import HomeButton from "@/app/components/HomeButton";

export const metadata = {
  alternates: { canonical: "/legal/cookies" },
  title: "Cookies Policy — KokoLearn.org",
  description: "How KokoLearn.org uses essential cookies and browser storage.",
};

export default function CookiesPage() {
  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-primary-50 via-white to-primary-50/30">
      {/* Simple header */}
      <header className="sticky top-0 z-50 w-full border-b border-primary-100/30 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/images/kokolearn-logo.png" alt="KokoLearn.org" width={44} height={44} className="drop-shadow-sm" />
          </Link>
          <div className="flex items-center gap-3">
              <BackButton className="font-semibold text-white hover:text-white/80" />
              <HomeButton className="font-semibold text-white hover:text-white/80" />
            </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto w-full max-w-3xl px-4 pt-24 pb-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-primary-100/30 bg-white p-8 shadow-sm sm:p-12">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Cookies Policy</h1>
          <p className="mt-2 text-sm text-gray-500">Last updated: December 2026</p>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-gray-700">

            <section>
              <h2 className="text-xl font-semibold text-gray-900">1. What Are Cookies?</h2>
              <p className="mt-2">
                Cookies are small text files stored on your device (computer, tablet, or mobile) when you visit a website. They help websites remember your preferences, recognise you on return visits, and improve your overall experience.
              </p>
              <p className="mt-2">
                KokoLearn.org uses cookies and similar technologies to provide, secure, and improve our educational platform.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">2. How We Use Cookies</h2>
              <p className="mt-2">
                We only use cookies and browser storage to run the service: signing you in, keeping your account secure and remembering choices you make. We do <strong>not</strong> use analytics, advertising or marketing cookies.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">3. What We Store</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-primary-200">
                      <th className="py-2 pr-4 font-semibold text-gray-900">What</th>
                      <th className="py-2 pr-4 font-semibold text-gray-900">Why</th>
                      <th className="py-2 font-semibold text-gray-900">How long</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-100">
                    <tr>
                      <td className="py-2 pr-4">Sign-in cookie</td>
                      <td className="py-2 pr-4">Keeps you signed in securely</td>
                      <td className="py-2">Until you sign out or your session expires</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Access code cookie</td>
                      <td className="py-2 pr-4">Opens the demo or staff area after you enter an access code</td>
                      <td className="py-2">Up to 12 hours</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Child profiles (browser storage)</td>
                      <td className="py-2 pr-4">Keeps a copy of the names, ages and interests you enter, so your dashboard can show them</td>
                      <td className="py-2">Until you clear your browser data</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Sign-in preference (browser storage)</td>
                      <td className="py-2 pr-4">Remembers which page to open after you sign in, if you ask us to</td>
                      <td className="py-2">Until you clear your browser data</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4">Feedback prompt (browser storage)</td>
                      <td className="py-2 pr-4">Remembers that you chose &ldquo;Maybe later&rdquo;</td>
                      <td className="py-2">Until you close the tab</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">4. Other Services</h2>
              <ul className="mt-2 list-disc pl-6 space-y-1">
                <li><strong>Cloudflare</strong> hosts our site and runs the check that tells people from bots on our forms. It may set security cookies.</li>
                <li><strong>Stripe</strong> takes payments on its own page. It sets its own cookies there, under its own policy.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">5. Your Choices</h2>
              <p className="mt-2">
                We don&apos;t show a cookie banner because we don&apos;t use optional cookies. If that changes, we will ask for your consent first.
              </p>
              <p className="mt-2">
                You can block or delete cookies in your browser settings, but you won&apos;t be able to sign in without the sign-in cookie. For help, visit <a href="https://www.aboutcookies.org" target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline">aboutcookies.org</a>.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">6. Children &amp; Cookies</h2>
              <p className="mt-2">
                The same rule applies when a child is learning: no analytics, advertising or tracking cookies.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">7. Updates to This Policy</h2>
              <p className="mt-2">
                We may update this Cookies Policy from time to time to reflect changes in technology, regulation, or our practices. We will notify you of any material changes via email or through a notice on our platform.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900">8. Contact</h2>
              <p className="mt-2">
                If you have any questions about our use of cookies:
              </p>
              <div className="mt-3 rounded-xl bg-primary-50 p-4 text-sm">
                <p><strong>Email:</strong> <a href="mailto:support@kokolearn.org" className="text-secondary hover:underline">support@kokolearn.org</a></p>
                <p className="mt-1"><strong>Company:</strong> AiConsultancy.org.uk (Grimsby)</p>
                <p className="mt-1"><strong>Founder &amp; CEO:</strong> Mark Fenty</p>
              </div>
            </section>

          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-primary-100/30 bg-primary-50/30 py-8">
        <div className="mx-auto max-w-5xl px-4 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} KokoLearn.org — Built by AiConsultancy.org.uk (Grimsby)</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
            <Link href="/" className="inline-flex items-center rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-white hover:bg-primary-600 transition-all">Home</Link>
            <Link href="/legal/privacy" className="text-primary hover:underline">Privacy Policy</Link>
            <Link href="/legal/cookies" className="text-primary hover:underline">Cookies Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
