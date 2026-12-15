import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Clock3,
  CreditCard,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  Sun,
  Timer,
  Users,
} from "lucide-react";
import { AcademyFilm } from "@/components/academy/academy-film";
import { HomeBookingDock } from "@/components/academy/home-booking-dock";
import {
  HeroLiveStatusCard,
  LiveCourtStrip,
} from "@/components/academy/live-court-strip";
import { OptionalCourtExplorer } from "@/components/academy/optional-court-explorer";
import { SiteFooter } from "@/components/academy/site-footer";
import { SiteHeader } from "@/components/academy/site-header";
import { VenueMap } from "@/components/academy/venue-map";
import { ACADEMY, formatMoney } from "@/lib/academy/config";
import { bookingDates } from "@/lib/academy/time";
import styles from "@/components/academy/home.module.css";

export const dynamic = "force-dynamic";

const CLUB_VOICES = [
  {
    initials: "VT",
    name: "Vikram Thapa",
    role: "Morning Member · GMS Road",
    quote:
      "7 AM singles on Court 1 before work has completely replaced my treadmill routine. Booking takes ten seconds and my ₹400 member rate kicks in automatically.",
  },
  {
    initials: "PS",
    name: "Priya Sharma",
    role: "Doubles Regular · Rajpur Road",
    quote:
      "The blue acrylic bounce and crisp floodlights hold up even at 10 PM. Knowing exact court availability before leaving home makes getting a foursome together effortless.",
  },
  {
    initials: "RJ",
    name: "Rohan Joshi",
    role: "Weekend Crew Captain",
    quote:
      "Four courts side by side means our whole crew can run ladders without waiting an hour between games. Instant UPI hold beats juggling group chats.",
  },
];

export default function HomePage() {
  const dates = bookingDates();

  return (
    <div className={styles.home}>
      <SiteHeader />

      <main id="main-content">
        <section className={styles.hero} aria-labelledby="home-heading">
          <div className={styles.heroMedia} aria-hidden="true">
            <Image
              src={ACADEMY.photos.evening}
              alt=""
              fill
              priority
              quality={90}
              sizes="100vw"
            />
          </div>
          <div className={styles.heroScrim} aria-hidden="true" />
          <div className={styles.heroCourtGrid} aria-hidden="true" />

          <div className={`academy-container ${styles.heroLayout}`}>
            <div className={styles.heroCopy}>
              <p className={styles.heroPill}>
                <span className={styles.livePulse} aria-hidden="true" />
                <MapPin size={14} aria-hidden="true" />
                GMS Road, Dehradun · Open Daily 6 AM – Midnight
              </p>

              <h1 id="home-heading">
                PLAY UNDER
                <br />
                <span className={styles.heroAccent}>THE LIGHTS.</span>
              </h1>

              <p className={styles.heroDescription}>
                Four regulation blue acrylic courts in Engineers Enclave. Book a
                court in seconds, play under crisp LED floodlights until midnight,
                or join our daily membership community.
              </p>

              <div className={styles.heroActions}>
                <Link href="/book" className={styles.heroPrimary}>
                  Book a court
                  <ArrowUpRight size={19} aria-hidden="true" />
                </Link>
                <Link href="/membership" className={styles.heroSecondary}>
                  Explore membership
                </Link>
              </div>

              <dl className={styles.heroSpecs}>
                <div>
                  <dt>Courts</dt>
                  <dd>04 Outdoor Acrylic</dd>
                </div>
                <div>
                  <dt>Court Fee</dt>
                  <dd>₹500 / hr · ₹400 Member</dd>
                </div>
                <div>
                  <dt>Hours (IST)</dt>
                  <dd>06:00 AM – 12:00 AM</dd>
                </div>
              </dl>
            </div>

            <HeroLiveStatusCard />
          </div>
        </section>

        <HomeBookingDock dates={dates} />

        <LiveCourtStrip />

        <section
          id="courts"
          className={`academy-container ${styles.venueSection}`}
          aria-labelledby="venue-heading"
        >
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionTag}>The Venue · GMS Road</span>
              <h2 id="venue-heading">BUILT FOR FAST RALLIES.</h2>
            </div>
            <p>
              Four blue outdoor courts framed for clear sightlines by day and
              glare-free LED floodlights long after sundown.
            </p>
          </div>

          <div className={styles.bentoGrid}>
            <article className={styles.bentoPhotoMain}>
              <Image
                src={ACADEMY.photos.daylight}
                alt="Daylight view across Doon Pickleball Academy's four outdoor blue courts"
                fill
                quality={90}
                sizes="(max-width:900px) 100vw, 60vw"
              />
              <div className={styles.bentoPhotoScrim} aria-hidden="true" />
              <div className={styles.bentoTopTags}>
                <span>Pro Cushion Acrylic</span>
                <span>USAPA Spec Nets</span>
              </div>
              <div className={styles.bentoPhotoBottom}>
                <div>
                  <strong>Engineers Enclave Phase 1</strong>
                  <span>
                    <MapPin size={14} aria-hidden="true" /> {ACADEMY.location}
                  </span>
                </div>
                <a
                  href={ACADEMY.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Directions <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </div>
            </article>

            <article className={styles.bentoLimeCard}>
              <div className={styles.bentoLimeHead}>
                <span className={styles.bentoBigNumber}>04</span>
                <div>
                  <strong>Outdoor Courts</strong>
                  <span>Side-by-side layout for drills &amp; doubles ladders</span>
                </div>
              </div>
              <div className={styles.bentoInsetPhoto}>
                <Image
                  src={ACADEMY.photos.reverse}
                  alt="Opposite baseline angle across the four blue pickleball courts"
                  fill
                  quality={90}
                  sizes="(max-width:900px) 100vw, 35vw"
                />
              </div>
            </article>

            <article className={styles.bentoNightCard}>
              <Image
                src="/images/academy-night.png"
                alt="Night play under elevated court floodlights at Doon Pickleball Academy"
                fill
                quality={90}
                sizes="(max-width:900px) 100vw, 45vw"
              />
              <div className={styles.bentoPhotoScrim} aria-hidden="true" />
              <div className={styles.bentoNightContent}>
                <span className={styles.bentoNightPill}>
                  <Sun size={13} aria-hidden="true" /> Night Floodlights
                </span>
                <h3>Play past sunset until 12:00 AM IST</h3>
                <p>
                  High-mast glare-free lighting keeps the kitchen line crisp for
                  late-evening leagues and post-work rallies.
                </p>
              </div>
            </article>

            <article className={styles.bentoSpecsCard}>
              <h3>Every session runs like clockwork</h3>
              <ul className={styles.bentoFeatureList}>
                <li>
                  <Timer size={18} aria-hidden="true" />
                  <div>
                    <strong>10-Minute Checkout Holds</strong>
                    <span>Atomic slot locking prevents double-bookings.</span>
                  </div>
                </li>
                <li>
                  <CreditCard size={18} aria-hidden="true" />
                  <div>
                    <strong>UPI, Cards &amp; Netbanking</strong>
                    <span>Instant confirmation &amp; verified receipts.</span>
                  </div>
                </li>
                <li>
                  <ShieldCheck size={18} aria-hidden="true" />
                  <div>
                    <strong>{formatMoney(ACADEMY.memberCourtPricePaise)}/hr Member Rate</strong>
                    <span>Automatic discount applied across all 4 courts.</span>
                  </div>
                </li>
                <li>
                  <Clock3 size={18} aria-hidden="true" />
                  <div>
                    <strong>Open 18 Hours Daily</strong>
                    <span>First serve at 6:00 AM, last rally at midnight.</span>
                  </div>
                </li>
              </ul>
            </article>
          </div>

          <OptionalCourtExplorer />
        </section>

        <section
          id="pricing"
          className={styles.pricingSection}
          aria-labelledby="play-heading"
        >
          <div className="academy-container">
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionTag}>Court &amp; Club Rates</span>
                <h2 id="play-heading">FIND YOUR KIND OF GAME.</h2>
              </div>
              <p>
                Book an entire private court for your crew, join daily open play
                at the academy desk, or unlock full club membership.
              </p>
            </div>

            <div className={styles.pricingGrid}>
              <article className={styles.priceCard}>
                <div className={styles.priceCardHead}>
                  <span className={styles.priceBadge}>Hourly Rental</span>
                  <LayoutGrid size={22} aria-hidden="true" />
                </div>
                <h3>Private Court</h3>
                <p>
                  Reserve one full court for up to four players for one hour.
                </p>
                <div className={styles.priceAmount}>
                  {formatMoney(ACADEMY.courtPricePaise)}
                  <span>/ court / hr</span>
                </div>
                <p className={styles.priceSub}>
                  {formatMoney(ACADEMY.memberCourtPricePaise)}/hr for active
                  members
                </p>
                <ul className={styles.priceChecklist}>
                  <li>
                    <Check size={16} aria-hidden="true" /> Choose Court 01–04 live
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> 14-day advance window
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Up to 4 players included
                  </li>
                </ul>
                <Link href="/book" className={styles.priceCtaSecondary}>
                  Reserve a court <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </article>

              <article className={`${styles.priceCard} ${styles.priceCardFeatured}`}>
                <div className={styles.priceCardHead}>
                  <span className={styles.priceBadgeFeatured}>Best Value</span>
                  <Sun size={22} aria-hidden="true" />
                </div>
                <h3>Academy Membership</h3>
                <p>
                  Build a daily court habit with reduced whole-court fees all
                  month.
                </p>
                <div className={styles.priceAmount}>
                  {formatMoney(ACADEMY.membershipPricePaise)}
                  <span>/ month</span>
                </div>
                <p className={styles.priceSub}>
                  Renews monthly · cancel renewal anytime
                </p>
                <ul className={styles.priceChecklist}>
                  <li>
                    <Check size={16} aria-hidden="true" /> 1 hour individual play
                    daily
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" />{" "}
                    {formatMoney(ACADEMY.memberCourtPricePaise)}/hr private court
                    bookings
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Priority VIP member
                    check-in
                  </li>
                </ul>
                <Link href="/membership" className={styles.priceCtaFeatured}>
                  Explore membership <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </article>

              <article className={styles.priceCard}>
                <div className={styles.priceCardHead}>
                  <span className={styles.priceBadge}>Drop-In</span>
                  <Users size={22} aria-hidden="true" />
                </div>
                <h3>Open Individual Play</h3>
                <p>
                  Arrive solo or as a pair — staff arrange balanced court rallies
                  on site.
                </p>
                <div className={styles.priceAmount}>
                  {formatMoney(ACADEMY.individualPricePaise)}
                  <span>/ person / hr</span>
                </div>
                <p className={styles.priceSub}>
                  Included daily for active monthly members
                </p>
                <ul className={styles.priceChecklist}>
                  <li>
                    <Check size={16} aria-hidden="true" /> No full foursome needed
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Club paddles available at
                    desk
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Arranged subject to court
                    space
                  </li>
                </ul>
                <Link href="/contact" className={styles.priceCtaSecondary}>
                  Plan your visit <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.cinemaSection} aria-labelledby="film-heading">
          <div className={`academy-container ${styles.cinemaLayout}`}>
            <div className={styles.cinemaCopy}>
              <span className={styles.cinemaEyebrow}>
                DOON, IN MOTION · 08 SECONDS
              </span>
              <h2 id="film-heading">
                THE DAY ENDS.
                <br />
                <span>THE RALLY DOESN&apos;T.</span>
              </h2>
              <p>
                From 6 AM warm-up serves to late-night floodlit matches, every
                detail on GMS Road is built to keep rallies crisp and schedules
                predictable.
              </p>
              <div className={styles.cinemaMetrics}>
                <div>
                  <strong>6 PM – 12 AM</strong>
                  <span>Prime LED floodlights</span>
                </div>
                <div>
                  <strong>72 slots / day</strong>
                  <span>Across 4 outdoor courts</span>
                </div>
              </div>
              <Link href="/book" className={styles.cinemaLink}>
                Check tonight&apos;s floodlight courts{" "}
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>

            <div className={styles.cinemaFilmWrap}>
              <AcademyFilm />
            </div>
          </div>
        </section>

        <section
          className={`academy-container ${styles.communitySection}`}
          aria-labelledby="community-heading"
        >
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionTag}>Dehradun Players</span>
              <h2 id="community-heading">ON COURT EVERY MORNING &amp; NIGHT.</h2>
            </div>
            <p>
              From early singles regulars to weekend corporate doubles crews,
              our four courts anchor the city&apos;s fastest-growing racquet
              community.
            </p>
          </div>

          <div className={styles.voicesGrid}>
            {CLUB_VOICES.map((voice) => (
              <article key={voice.name} className={styles.voiceCard}>
                <p className={styles.voiceQuote}>&ldquo;{voice.quote}&rdquo;</p>
                <div className={styles.voiceAuthor}>
                  <span className={styles.voiceAvatar} aria-hidden="true">
                    {voice.initials}
                  </span>
                  <div>
                    <strong>{voice.name}</strong>
                    <span>{voice.role}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          className={`academy-container ${styles.questions}`}
          aria-labelledby="questions-heading"
        >
          <div className={styles.questionsIntro}>
            <span className={styles.sectionTag}>Player Guide</span>
            <h2 id="questions-heading">BEFORE YOUR FIRST GAME.</h2>
            <p>
              Clear rules on court pricing, solo drop-ins, monthly memberships,
              and cancellations before you head to GMS Road.
            </p>
          </div>

          <div className={styles.questionList}>
            <details>
              <summary>Is the ₹500 court price per person?</summary>
              <p>
                No. {formatMoney(ACADEMY.courtPricePaise)} reserves an entire
                court for up to four players for one hour. An active paid member
                pays {formatMoney(ACADEMY.memberCourtPricePaise)}. Open
                individual play is {formatMoney(ACADEMY.individualPricePaise)}{" "}
                per person per hour, arranged at the academy desk.
              </p>
            </details>
            <details>
              <summary>Can I play if I don&apos;t have a group of four?</summary>
              <p>
                Yes. Reach us on <a href={ACADEMY.phoneHref}>{ACADEMY.phone}</a>{" "}
                before travelling or stop by the academy desk to join open
                individual-play sessions, subject to court space.
              </p>
            </details>
            <details>
              <summary>Does membership include a free private court?</summary>
              <p>
                Monthly membership includes one hour of individual play each day
                (recorded at the front desk) plus{" "}
                {formatMoney(ACADEMY.memberCourtPricePaise)}/hour private court
                rates. Unused daily hours do not roll over.{" "}
                <Link href="/membership">View full membership details</Link>.
              </p>
            </details>
            <details>
              <summary>How do booking holds and cancellations work?</summary>
              <p>
                Continuing from court selection locks the court for 10 minutes
                while checkout completes. For booking changes or weather-related
                cancellations, contact the front desk with your booking ID.{" "}
                <Link href="/terms">Read booking terms</Link>.
              </p>
            </details>
            <details>
              <summary>Are paddles and balls available at the venue?</summary>
              <p>
                All four courts are outdoor cushioned acrylic. Paddles, balls,
                and current weather/court conditions can be confirmed ahead of
                your visit via <a href={ACADEMY.phoneHref}>{ACADEMY.phone}</a> or{" "}
                <Link href="/contact">our contact page</Link>.
              </p>
            </details>
          </div>
        </section>

        <section id="visit" className={`academy-container ${styles.visitSection}`}>
          <div className={styles.visitCard}>
            <div className={styles.visitInfo}>
              <span className={styles.sectionTag}>Visit the Courts</span>
              <h2>SEE YOU ON THE BLUE.</h2>
              <p className={styles.visitAddress}>{ACADEMY.address}</p>
              <dl className={styles.visitDetails}>
                <div>
                  <dt>Hours</dt>
                  <dd>Every day · 6:00 AM – Midnight (IST)</dd>
                </div>
                <div>
                  <dt>Front Desk</dt>
                  <dd>
                    <a href={ACADEMY.phoneHref}>{ACADEMY.phone}</a>
                  </dd>
                </div>
              </dl>
              <div className={styles.visitActions}>
                <a
                  href={ACADEMY.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="academy-button"
                >
                  Get Google Maps directions{" "}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
                <Link href="/contact" className="academy-button-secondary">
                  Contact &amp; venue info
                </Link>
              </div>
            </div>

            <div className={styles.visitMapFrame}>
              <VenueMap />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
