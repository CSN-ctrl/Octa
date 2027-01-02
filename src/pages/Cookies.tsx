import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cookie } from "lucide-react";
import { PageShell } from "@/components/PageShell";

const LAWYER_DRAFT_BANNER =
  "DRAFT FOR LAWYER REVIEW. This Cookie Policy is not final and must be reviewed by a lawyer before it is published. Remove this note before publishing.";

export default function Cookies() {
  return (
    <PageShell
      icon={Cookie}
      title="Cookie Policy"
      description="How sarakt.com uses cookies, browser storage, and similar technologies."
    >
      <Card variant="elevated" className="border-primary/15">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Cookie Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 app-prose text-sm text-muted-foreground leading-relaxed">
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-foreground text-sm font-medium">
            {LAWYER_DRAFT_BANNER}
          </p>

          <p className="text-foreground font-medium">Last updated: [DATE OF PUBLICATION]</p>

          <p>
            This Cookie Policy explains how cookies, browser storage and similar technologies are used on sarakt.com,
            the website for Sarakt, the Genesis world of Chaos Star Universe, operated by Octa Investment Group. It
            describes the site as it works today, with Wave 1 Plot, Permit and Building collectibles live on Base.
          </p>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">1. Before you interact with the site</h2>
            <p>
              When you visit sarakt.com without signing in or using a feature, the site does not store anything in your
              browser&apos;s local storage or session storage. [VERIFY: confirmed for plain page loads on 2 January 2027.
              Response headers for /, /cookies, /docs, /docs/features, /docs/economy, /lore and /ilo had no Set-Cookie,
              and QA found no cookies or browser storage on 31 page loads without interaction.]
            </p>
            <p>
              sarakt.com sets no tracking or advertising cookies. Its only cookie is sidebar:state, a functional
              interface preference that remembers whether the dashboard sidebar is open or closed. It is set only when
              you toggle the sidebar in the dashboard, which requires signing in, and it lasts 7 days. [VERIFY: that
              sidebar:state is never set before interaction, checked on the PR preview]
            </p>
            <p>
              One exception: if you open sarakt.com through a referral link that contains a ref or affiliate parameter,
              the site saves that referral code in your browser&apos;s local storage (key: chaosstar_affiliate_code),
              even if you are not signed in. [VERIFY] [CONFIRM WITH FRONTEND: how long this entry is kept]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">2. Analytics: Vercel Web Analytics</h2>
            <p>
              sarakt.com uses Vercel Web Analytics to count page views and see aggregated traffic statistics. Vercel Web
              Analytics does not use cookies and does not store anything on your device. Vercel identifies visitors with
              a hash created from the incoming request. That hash is valid for one day and is then reset, and the
              visitor session data is discarded after 24 hours. Page views are recorded when pages load, including before
              you sign in.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">3. Sign-in and sessions: Supabase</h2>
            <p>
              If you create an account or sign in, the site uses Supabase for authentication. After you sign in,
              Supabase keeps your session in your browser&apos;s local storage (key: chaosstar-supabase-auth) so that you
              stay signed in between visits. The session is made up of an access token and a refresh token:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong className="text-foreground font-medium">Access token:</strong> short-lived. Supabase describes
                access tokens as usually lasting between 5 minutes and 1 hour, with 1 hour as the default. [CONFIRM IN
                SUPABASE DASHBOARD: the access-token lifetime set for this project]
              </li>
              <li>
                <strong className="text-foreground font-medium">Refresh token:</strong> used to get a new access token.
                Supabase describes refresh tokens as not expiring on their own, but each one can be used only once. By
                default a session stays active until you sign out or another action ends it. A project can also set an
                inactivity timeout or a maximum session lifetime. [CONFIRM IN SUPABASE DASHBOARD: whether this project
                sets an inactivity timeout or maximum session lifetime]
              </li>
            </ul>
            <p>
              During sign-up, sign-in or password-reset steps, Supabase may also store a temporary code verifier in local
              storage (key: chaosstar-supabase-auth-code-verifier). It is removed when the step is completed. [CONFIRM
              WITH FRONTEND]
            </p>
            <p>
              When you sign out, or clear this site&apos;s data in your browser, the stored session is removed from your
              browser.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">4. Fonts</h2>
            <p>
              The fonts on sarakt.com are hosted on sarakt.com itself. The site does not load fonts from Google Fonts or
              other third-party font services. [VERIFY AFTER DEPLOY: Google Fonts was still loaded on the live site on 2
              January 2027. Publish this section only once the self-hosted fonts are live.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">5. Storage used by the site</h2>
            <p>
              The table lists the cookies and browser storage the site uses, grouped by purpose. Local storage stays in
              your browser until you clear site data in your browser settings or the site removes a specific entry.
              Session storage lasts only until you close the
              browser tab.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-border/40 rounded-lg">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="p-2 font-medium text-foreground">Purpose</th>
                    <th className="p-2 font-medium text-foreground">Storage and keys</th>
                    <th className="p-2 font-medium text-foreground">What it stores</th>
                    <th className="p-2 font-medium text-foreground">When it is set</th>
                    <th className="p-2 font-medium text-foreground">How long it lasts</th>
                  </tr>
                </thead>
                <tbody className="align-top">
                  <tr className="border-b border-border/30">
                    <td className="p-2">Sign-in and session</td>
                    <td className="p-2">
                      Local storage: chaosstar-supabase-auth, chaosstar-supabase-auth-code-verifier. Session storage:
                      oauth_code_verifier, oauth_state
                    </td>
                    <td className="p-2">
                      Your sign-in session and the one-time codes used to complete a secure sign-in
                    </td>
                    <td className="p-2">When you sign up or sign in</td>
                    <td className="p-2">
                      The session stays until you sign out. The one-time sign-in codes are removed when you close the
                      tab.
                    </td>
                  </tr>
                  <tr className="border-b border-border/30">
                    <td className="p-2">Referral</td>
                    <td className="p-2">Local storage: chaosstar_affiliate_code</td>
                    <td className="p-2">The referral code from a link you opened</td>
                    <td className="p-2">
                      When you open a link containing ?ref= or ?affiliate=, even before signing in
                    </td>
                    <td className="p-2">
                      Until you clear your browser&apos;s site data. It has no automatic expiry.
                    </td>
                  </tr>
                  <tr className="border-b border-border/30">
                    <td className="p-2">Product analytics</td>
                    <td className="p-2">Local storage: octa_product_analytics_buffer</td>
                    <td className="p-2">
                      A short list of up to 50 recent product events, such as sign-up completed, wallet connected,
                      deposit started or credited, plot purchased and certificate viewed. Each event records the page and
                      the time, and a wallet address only if the action involved one. No email is stored.
                    </td>
                    <td className="p-2">After you interact with those features</td>
                    <td className="p-2">
                      Kept on your device until you clear site data; only the latest 50 events are kept.
                    </td>
                  </tr>
                  <tr className="border-b border-border/30">
                    <td className="p-2">Onboarding and interface preferences</td>
                    <td className="p-2">
                      Local storage: octa_phase1_onboarding_dismissed, fh_created. Session storage:
                      octa_chunk_reload_once. Cookie: sidebar:state
                    </td>
                    <td className="p-2">
                      Whether you&apos;ve dismissed the onboarding guide or finished a setup step, a one-time reload
                      flag used after a loading error, and whether the sidebar is open or closed
                    </td>
                    <td className="p-2">
                      After sign-in; the sidebar cookie only when you toggle the sidebar
                    </td>
                    <td className="p-2">
                      The sidebar cookie lasts 7 days, the reload flag until you close the tab, and the others until
                      you clear site data.
                    </td>
                  </tr>
                  <tr className="border-b border-border/30">
                    <td className="p-2">Demo and simulation data</td>
                    <td className="p-2">
                      Local storage: sim_mode, mock_star_systems, mock_planets, octa_permit_applications_mock_v1
                    </td>
                    <td className="p-2">Sample data for demo and simulation views</td>
                    <td className="p-2">When you use those views</td>
                    <td className="p-2">Until you clear site data.</td>
                  </tr>
                  <tr className="border-b border-border/30">
                    <td className="p-2">Technical cache</td>
                    <td className="p-2">Local storage: contract_addresses</td>
                    <td className="p-2">Cached public smart-contract addresses. No personal data.</td>
                    <td className="p-2">When the app loads contract information</td>
                    <td className="p-2">Until you clear site data.</td>
                  </tr>
                  <tr className="border-b border-border/30">
                    <td className="p-2">Wallet and transfer history</td>
                    <td className="p-2">
                      Local storage: recent_recipients_{"{account}"}, transfers_{"{address}"}, octa_onchain_deposits_v1
                    </td>
                    <td className="p-2">
                      Up to 5 recent transfer recipients, your transfer history, and up to 30 recent test-network
                      deposits (transaction ID, amounts, time and status)
                    </td>
                    <td className="p-2">After sign-in, when you make transfers or deposits</td>
                    <td className="p-2">Until you clear site data.</td>
                  </tr>
                  <tr>
                    <td className="p-2">Digital ID and personal vault</td>
                    <td className="p-2">
                      Local storage: chaosstar_digital_id, chaosstar_digital_id_wallets, chaosstar_digital_id_vault,
                      chaosstar_digital_id_sync_enabled, octavia_universal_wallets
                    </td>
                    <td className="p-2">
                      [HOLD: pending Frontend check of what _vault and octavia_universal_wallets store]
                    </td>
                    <td className="p-2">[HOLD]</td>
                    <td className="p-2">[HOLD]</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              The same events are also recorded in our own database (hosted by Supabase), linked to your account if you
              are signed in, to help us understand how features are used. This is separate from Vercel Web Analytics,
              which stores nothing on your device.
            </p>
            <p>
              Apart from your sign-in session (removed when you sign out), tab-only items (removed when you close the
              tab) and the sidebar cookie (7 days), this information stays on your device until you clear your
              browser&apos;s site data. You can clear all of it at any time in your browser settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">6. Wallets</h2>
            <p>
              Connecting a wallet is optional. If you connect a wallet on Base, your wallet extension or wallet app may
              store its own data in your browser or on your device. That storage is controlled by your wallet provider,
              not by sarakt.com. [CONFIRM WITH FRONTEND: that the site itself stores no wallet connection state.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">7. Managing cookies and browser storage</h2>
            <p>
              You can view, block or delete cookies and site data in your browser settings, which clears all of the
              storage listed above. You can clear all of this storage in your browser settings. If you delete the
              Supabase session entry, you will be signed out on that browser.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">8. Changes to this policy</h2>
            <p>
              If the cookies, storage or services the site uses change, this policy will be updated and the &quot;Last
              updated&quot; date above will change.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-foreground font-semibold text-sm">9. Contact</h2>
            <p>Questions about this policy can be sent to support@sarakt.com.</p>
          </section>
        </CardContent>
      </Card>
    </PageShell>
  );
}