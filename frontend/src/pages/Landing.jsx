import { Link } from "react-router-dom";
import { ArrowRight, ArrowUp, ArrowUpRight, Building2, HandHeart, KeyRound, MapPin, ShieldCheck, Truck } from "lucide-react";
import Brand from "../components/Brand";
import Icon from "../components/Icon";
// https://www.pexels.com/photo/a-chicken-meal-in-a-ceramic-bowl-9609868/
import biryani from "../assets/biryani.jpg";
import ImpactBand from "../features/landing/ImpactBand";
import RescueSteps from "../features/landing/RescueSteps";
import "../features/landing/landing.css";

function Wordmark() {
  return <a href="#top" className="wordmark"><Brand /></a>;
}

function Hero() {
  return (
    <section className="wrap hero" aria-labelledby="headline">
      <div>
        <p className="eyebrow">Community food rescue</p>
        <h1 id="headline">Good food.<br />Right place.<br /><em>Right time.</em></h1>
        <p className="intro">Plate2Plate connects kitchens with verified NGOs so surplus food reaches people while it’s still fresh.</p>
        <div className="actions">
          <Link className="action primary" to="/login?role=donor">Donate food <Icon glyph={ArrowRight} /></Link>
          <Link className="action alternate" to="/login?role=ngo"><Icon glyph={HandHeart} /> Join as an NGO</Link>
        </div>
      </div>
      <figure>
        <img src={biryani} width="1520" height="1140" fetchPriority="high" alt="Chicken biryani topped with fresh herbs and fried onions, served with curry and raita" />
        <figcaption>
          <a href="#trust">
            <span><Icon glyph={ShieldCheck} size={23} /></span>
            How we verify pickups
            <Icon glyph={ArrowUpRight} />
          </a>
        </figcaption>
      </figure>
    </section>
  );
}

const partners = [
  { role: "donor", icon: Building2, title: "I have food to share", copy: "Run a hotel, bakery or event? Register your kitchen, list the portions you have left and set a pickup deadline.", action: "Register as a donor" },
  { role: "ngo", icon: HandHeart, title: "I organise collections", copy: "Register your NGO for review. Once approved, your team can claim meals, coordinate pickups and share surplus with partner NGOs.", action: "Register an NGO" },
];

function Join() {
  return (
    <section className="wrap join" id="join">
      <p className="eyebrow">Get involved</p>
      <h2>How would you like to help?</h2>
      <div className="partners">
        {partners.map(({ role, icon, title, copy, action }) => (
          <article key={role}>
            <Icon glyph={icon} size={32} />
            <h3>{title}</h3>
            <p>{copy}</p>
            <Link className="action primary" to={"/login?role=" + role}>{action}<Icon glyph={ArrowRight} /></Link>
          </article>
        ))}
      </div>
    </section>
  );
}

const safeguards = [
  [ShieldCheck, "Who can claim a donation?", "An administrator reviews each NGO before it can claim food. Once a claim succeeds, the listing closes to other teams."],
  [MapPin, "How do I follow a collection?", "When the collecting team shares its location, the donor can follow the pickup on a map. Location access requires the team's permission."],
  [KeyRound, "How is pickup confirmed?", "At collection, the donor generates a six-digit code. The volunteer enters it to confirm the handover. Delivery is recorded separately."],
  [Truck, "What if nobody can collect in time?", "The donor sets a deadline. Once it passes, the platform stops accepting new claims for that listing."],
];

export default function Landing() {
  return (
    <div className="landing" id="top">
      <a className="sr-only focus:not-sr-only" href="#main">Skip to content</a>
      <header className="wrap mast">
        <Wordmark />
        <nav aria-label="Page sections"><a href="#process">How it works</a><a href="#impact">Impact</a><a href="#trust">Verification</a></nav>
        <div className="actions"><Link to="/login">Log in</Link><a href="#join" className="action primary">Get started <Icon glyph={ArrowRight} /></a></div>
      </header>
      <main id="main">
        <Hero />
        <ImpactBand />
        <section id="about" className="wrap py-12 grid gap-5 md:grid-cols-2">
          <h2 className="text-3xl font-bold">About Plate2Plate</h2>
          <p className="leading-7 text-muted">We connect local kitchens with organisations that distribute meals. Both partners apply for review before sharing food. From the first listing to delivery, each team can follow the same pickup and see the servings it helped rescue.</p>
        </section>
        <RescueSteps />
        <Join />
        <section className="wrap trust" id="trust">
          <div><p className="eyebrow">Trust & verification</p><h2>Before you share</h2></div>
          <div>{safeguards.map(([icon, question, answer]) => (
            <details key={question}><summary><Icon glyph={icon} size={20} />{question}</summary><p>{answer}</p></details>
          ))}</div>
        </section>
        <section className="closing"><h2>Share your next surplus meal.</h2><a className="action primary" href="#join">Join Plate2Plate <Icon glyph={ArrowRight}/></a></section>
      </main>
      <footer><div className="wrap mast">
        <Wordmark />
        <nav aria-label="Footer"><a href="#about">About</a><a href="#process">How it works</a><a href="#join">Register</a><Link to="/login">Log in</Link></nav>
        <a href="#top">Back to top <Icon glyph={ArrowUp} /></a>
      </div></footer>
    </div>
  );
}
