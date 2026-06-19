import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy — Recon',
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="mb-2">
        <span className="label">Legal</span>
      </div>
      <h1 className="display mb-2 text-2xl font-light text-[#f5f5f5]">Privacy Policy</h1>
      <p className="mono mb-10 text-xs text-[#707070]">Effective date: June 19, 2026</p>

      <div className="border-t border-[#222222] pt-8 legal-prose">
        <p>
          This Privacy Policy explains how Recon ("Recon," "we," "us") collects, uses, and shares
          information when you use the website and app at ridewithrecon.com (the "Service").
        </p>
        <p>
          Recon is operated by an individual. If you have questions about this policy or your data,
          contact us at{' '}
          <a href="mailto:support@ridewithrecon.com">support@ridewithrecon.com</a>.
        </p>
        <p>
          We've tried to write this plainly. If anything is unclear, email us and we'll explain.
        </p>

        <hr />

        <h2>1. Information we collect</h2>

        <p>
          <strong>Account information.</strong> When you create an account, we collect your email
          address and a password. Authentication and password storage are handled by our provider,
          Supabase; we do not see or store your raw password.
        </p>
        <p>
          <strong>Rider profile information.</strong> Information you choose to add to your profile,
          which may include your body weight, FTP, experience level, gear weight, age, and unit
          preference. These are used to calculate pacing and fueling estimates. Most are optional.
        </p>
        <p>
          <strong>Race information.</strong> Information about races you add, including names, dates,
          locations, distances, elevation, discipline, descriptions, and source URLs, and any GPX
          course files you upload (which contain route coordinates and elevation data).
        </p>
        <p>
          <strong>Generated information.</strong> Briefs and analyses the Service produces from your
          inputs, including course analysis, pacing and fueling plans, weather summaries, and
          checklists.
        </p>
        <p>
          <strong>Usage analytics.</strong> We use Vercel Web Analytics to understand aggregate
          traffic (such as page views and general usage patterns). This analytics is cookieless and
          does not collect personally identifying information or track you across other sites.
        </p>

        <h2>2. How we use information</h2>

        <p>
          We use your information to provide and operate the Service: to run your account, generate
          your race briefs, save your races, and improve how Recon works. We do not sell your
          personal information.
        </p>

        <h2>3. Services that process your data</h2>

        <p>
          To operate, Recon relies on the following third-party services, and relevant data is
          shared with them only to provide the Service:
        </p>
        <ul>
          <li>
            <strong>Supabase</strong> — hosts our database, authentication, and file storage (your
            account, profile, races, and uploaded GPX files).
          </li>
          <li>
            <strong>Vercel</strong> — hosts the Service and provides the cookieless usage analytics
            described above.
          </li>
          <li>
            <strong>Anthropic (Claude API)</strong> — when you request AI analysis, the relevant
            race text (such as a race description you provide or paste) is sent to Anthropic to
            generate the analysis. Per Anthropic's API terms, inputs sent through the API are not
            used to train their models.
          </li>
          <li>
            <strong>Open-Meteo</strong> — provides weather forecasts and historical data; we send
            race location coordinates to retrieve a forecast.
          </li>
          <li>
            <strong>Nominatim (OpenStreetMap)</strong> — provides geocoding; we send a race's
            location text to look up its coordinates when no GPS file is available.
          </li>
        </ul>
        <p>
          Each of these has its own privacy practices. We share only what's needed for that service
          to function.
        </p>

        <h2>4. Cookies</h2>

        <p>
          Recon uses essential cookies required for sign-in and keeping you logged in. We do not use
          third-party advertising or cross-site tracking cookies, and our usage analytics is
          cookieless. Because of this, Recon does not require a cookie consent banner.
        </p>

        <h2>5. Data retention</h2>

        <p>
          We keep your information for as long as your account is active. You can delete individual
          races at any time, which removes the race, its brief, and its uploaded file. If you ask us
          to delete your account, we will delete your account and associated data (see Section 6).
        </p>

        <h2>6. Your choices and rights</h2>

        <ul>
          <li>
            <strong>Access and update:</strong> You can view and edit your profile and race
            information at any time in the app.
          </li>
          <li>
            <strong>Delete races:</strong> You can delete any race you've created, which also
            deletes its brief and uploaded GPX file.
          </li>
          <li>
            <strong>Delete your account:</strong> To delete your account and all associated data,
            email us at{' '}
            <a href="mailto:support@ridewithrecon.com">support@ridewithrecon.com</a> and we will
            process the deletion. (A self-service account-deletion option may be added in the
            future.)
          </li>
        </ul>
        <p>
          Depending on where you live, you may have additional rights over your personal data. Email
          us to exercise them and we'll do our best to help.
        </p>

        <h2>7. Security</h2>

        <p>
          We protect your data with measures including row-level access controls in our database (so
          users can only access their own data), encryption of data in transit, and restricted
          administrative access. No method of storage or transmission is completely secure, so we
          cannot guarantee absolute security.
        </p>
        <p>
          Recon's operator may access user data through an internal administrative tool for the
          purpose of operating, maintaining, and supporting the Service.
        </p>

        <h2>8. Children</h2>

        <p>
          Recon is not intended for children under 13, and you must be at least 13 years old to use
          it. We do not knowingly collect personal information from children under 13. If you believe
          a child under 13 has provided us information, email us and we will delete it.
        </p>

        <h2>9. International users</h2>

        <p>
          Recon is operated from the United States, and your information is processed and stored in
          the United States and by the services listed in Section 3. By using Recon, you understand
          your information may be processed in the United States.
        </p>

        <h2>10. Changes to this policy</h2>

        <p>
          We may update this policy from time to time. When we do, we'll change the effective date
          above and, for significant changes, make a reasonable effort to notify you.
        </p>

        <h2>11. Contact</h2>

        <p>
          Questions about this policy or your data:{' '}
          <a href="mailto:support@ridewithrecon.com">support@ridewithrecon.com</a>
        </p>

        <hr />

        <p className="italic">
          This policy describes Recon's current practices in good faith. It is provided for
          transparency and is not legal advice.
        </p>

        <div className="mt-10 border-t border-[#222222] pt-6">
          <Link href="/terms" className="link-muted text-sm">
            Terms of Service →
          </Link>
        </div>
      </div>
    </div>
  )
}
