import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Service — Recon',
}

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="mb-2">
        <span className="label">Legal</span>
      </div>
      <h1 className="display mb-2 text-2xl font-light text-[#f5f5f5]">Terms of Service</h1>
      <p className="mono mb-10 text-xs text-[#707070]">Effective date: June 19, 2026</p>

      <div className="border-t border-[#222222] pt-8 legal-prose">
        <p>
          These Terms of Service ("Terms") govern your use of Recon, the website and app at
          ridewithrecon.com (the "Service"). By creating an account or using the Service, you agree
          to these Terms. If you don't agree, don't use the Service.
        </p>
        <p>
          Recon is operated by an individual ("Recon," "we," "us"). Contact:{' '}
          <a href="mailto:support@ridewithrecon.com">support@ridewithrecon.com</a>.
        </p>

        <hr />

        <h2>1. Eligibility</h2>

        <p>
          You must be at least 13 years old to use Recon. By using the Service, you confirm that
          you are 13 or older. If you are under the age of majority where you live, you should
          review these Terms with a parent or guardian.
        </p>

        <h2>2. What Recon does</h2>

        <p>
          Recon is a race-intelligence tool for mountain bike and gravel racers. You provide race
          details and rider information, and Recon generates course analysis, pacing and fueling
          estimates, weather summaries, checklists, and a printable brief. The Service depends on
          the information you provide and on third-party data sources.
        </p>

        <h2>3. Your account</h2>

        <p>
          You're responsible for keeping your login credentials secure and for activity under your
          account. Provide accurate information, and let us know if you suspect unauthorized use of
          your account.
        </p>

        <h2>4. Not professional advice — and assumption of risk</h2>

        <p>
          <strong>This section is important. Please read it.</strong>
        </p>
        <p>
          Recon's outputs — including pacing strategies, fueling and hydration plans, weather
          interpretations, gear and checklist suggestions, and any AI-generated analysis — are{' '}
          <strong>informational estimates and general guidance only</strong>. They are{' '}
          <strong>not</strong> medical, nutritional, health, coaching, or safety advice, and they
          are not a substitute for professional judgment.
        </p>
        <ul>
          <li>
            Consult a qualified professional (such as a physician, registered dietitian, or coach)
            before acting on fueling, hydration, training, or health-related information, especially
            if you have any medical condition.
          </li>
          <li>
            Cycling, mountain biking, gravel racing, and related activities are{' '}
            <strong>inherently dangerous</strong> and can result in serious injury or death. You
            participate at your own risk.
          </li>
          <li>
            You are solely responsible for your own decisions, pacing, nutrition, equipment, and
            safety. Always use your own judgment and follow the rules and guidance of race
            organizers and authorities.
          </li>
        </ul>
        <p>
          You agree that you use Recon's outputs at your own risk and that you will not rely on them
          as your sole basis for any health, safety, or race-day decision.
        </p>

        <h2>5. Accuracy and AI</h2>

        <p>
          Recon is designed to ground its analysis in sources and to avoid presenting unsupported
          claims, but no analysis is perfect. Data may be incomplete, outdated, or wrong, weather
          and forecasts change, and AI-generated content can contain errors. Verify important
          information independently before relying on it.
        </p>

        <h2>6. Acceptable use</h2>

        <p>You agree not to:</p>
        <ul>
          <li>use the Service to violate any law or another person's rights;</li>
          <li>
            attempt to access data that isn't yours, or interfere with the Service's security or
            operation;
          </li>
          <li>scrape, overload, or abuse the Service or its underlying providers;</li>
          <li>
            reverse engineer or attempt to extract source code, except as permitted by law;
          </li>
          <li>upload content you don't have the right to use.</li>
        </ul>
        <p>We may suspend or terminate accounts that violate these Terms.</p>

        <h2>7. Your content</h2>

        <p>
          You keep ownership of the information and files you provide (your profile, races, and GPX
          files). You grant Recon the permission needed to store, process, and display that content
          in order to provide the Service to you, including sending relevant data to the
          third-party services described in our Privacy Policy. You're responsible for having the
          rights to anything you upload.
        </p>

        <h2>8. Recon's content</h2>

        <p>
          The Service itself — its design, code, and original content — belongs to Recon and is
          protected by applicable law. These Terms don't grant you rights to it beyond using the
          Service as intended.
        </p>

        <h2>9. Paid features</h2>

        <p>
          Recon may offer paid features in the future. When it does, additional terms (including
          billing, subscription, and cancellation terms) will apply and will be presented to you
          before you purchase.
        </p>

        <h2>10. Disclaimers</h2>

        <p>
          The Service is provided <strong>"as is" and "as available," without warranties of any
          kind</strong>, express or implied, including any implied warranties of merchantability,
          fitness for a particular purpose, and non-infringement. We don't warrant that the Service
          will be uninterrupted, error-free, or accurate.
        </p>

        <h2>11. Limitation of liability</h2>

        <p>
          To the fullest extent permitted by law, Recon and its operator will not be liable for any
          indirect, incidental, special, consequential, or punitive damages, or for any loss arising
          from your use of (or inability to use) the Service or your reliance on its outputs,
          including any injury, health, or race-related outcome. Where liability cannot be excluded,
          it is limited to the maximum extent permitted by law.
        </p>

        <h2>12. Termination</h2>

        <p>
          You can stop using Recon and delete your account at any time (see the Privacy Policy). We
          may suspend or terminate access if you violate these Terms or to protect the Service.
        </p>

        <h2>13. Changes to these Terms</h2>

        <p>
          We may update these Terms from time to time. When we do, we'll update the effective date
          and, for significant changes, make a reasonable effort to notify you. Continued use after
          changes means you accept the updated Terms.
        </p>

        <h2>14. Governing law</h2>

        <p>
          These Terms are governed by the laws of the State of Utah, United States, without regard
          to its conflict-of-laws rules.
        </p>

        <h2>15. Contact</h2>

        <p>
          Questions about these Terms:{' '}
          <a href="mailto:support@ridewithrecon.com">support@ridewithrecon.com</a>
        </p>

        <hr />

        <p className="italic">
          These Terms are provided in good faith to describe the rules of using Recon. They are not
          legal advice. As Recon grows or begins charging for features, you should have these
          reviewed by a qualified attorney.
        </p>

        <div className="mt-10 border-t border-[#222222] pt-6">
          <Link href="/privacy" className="link-muted text-sm">
            Privacy Policy →
          </Link>
        </div>
      </div>
    </div>
  )
}
