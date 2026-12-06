import { useEffect, type ReactElement } from "react";
import { BsArrowRightShort, BsBoxSeam } from "react-icons/bs";
import { FaHandshake, FaUser } from "react-icons/fa";
import { FiPhone } from "react-icons/fi";
import { useAos } from "../aos";
import photo from "../assets/DistributorsTop.jpg";
import Footer from "../components/Footer/Footer";
import { Closing, PageButton, PageTop } from "../components/ForPages/ForPages";
import { portalRegister, portalSignIn } from "../distributorSignUp";
import { usePageTitle } from "../pageTitle";

const steps = [
  { title: "Apply online", text: "Tell us about your business and where you are." },
  { title: "We review it", text: "Charis reviews your application." },
  { title: "Order in your account", text: "Once approved, see prices and order in your distributor account. Each product has a minimum order, and any delivery charge is shown when you order." },
  { title: "Pay by bank transfer", text: "Pay using your invoice and upload your receipt." },
  { title: "We deliver", text: "We confirm your payment and deliver at least 7 days later, depending on where you are and how much you order, so order early." },
  { title: "Resell", text: "Sell on to shops and customers in your area." },
] as const;

export default function DistributorsPage(): ReactElement {
  usePageTitle("Become a Charis distributor | Charis Foods");
  useEffect(() => { window.scrollTo(0, 0) }, []);
  useAos();

  return (
    <div className="forPage distributorsPage">
      <main className="forPage__inner">
        <PageTop
          label="For distributors"
          title="Become a Charis distributor"
          lead={<>Buy Charis Foods in bulk at distributor prices and resell in your area, <strong>or</strong> earn by bringing Charis to supermarkets. Do either, or both.</>}
          photo={photo}
          photoPosition="30% 30%"
          buttons={
            <>
              <PageButton to={portalRegister} external icon={<BsArrowRightShort />}>Become a distributor</PageButton>
              <PageButton to={portalSignIn} external outline aos="fade-up" icon={<FaUser />}>Distributor sign in</PageButton>
            </>
          }
        />

        <section className="forPage__section forPage__side forPage__centre" aria-labelledby="ways">
          <h2 id="ways" className="forPage__heading">Two ways to earn with Charis</h2>
          <div className="forPage__ways">
            <div className="forPage__wayCard">
              <span className="forPage__iconCircle" data-aos="zoom-in" aria-hidden="true"><BsBoxSeam /></span>
              <span className="forPage__wayLabel">Way 1</span>
              <h3 className="forPage__cardTitle">Buy in bulk and resell</h3>
              <p className="forPage__cardText">Order cartons and packs at distributor prices, pay, and sell them on in your area at your own price.</p>
              <a className="forPage__readMore" href="#how-it-works">Read more</a>
            </div>
            <span className="forPage__or" data-aos="zoom-in" aria-hidden="true">or</span>
            <div className="forPage__wayCard">
              <span className="forPage__iconCircle" data-aos="zoom-in" aria-hidden="true"><FaHandshake /></span>
              <span className="forPage__wayLabel">Way 2</span>
              <h3 className="forPage__cardTitle">Bring Charis to supermarkets</h3>
              <p className="forPage__cardText">As an approved distributor, introduce a supermarket. Charis supplies it and, once we link it to you, you earn on its orders as the middleman, with no stock to buy.</p>
              <a className="forPage__readMore" href="#introduce">Read more</a>
            </div>
          </div>
          <p className="forPage__pill">Do one, or do both. It's up to you.</p>
        </section>

        <section className="forPage__section forPage__side" aria-labelledby="how-it-works">
          <span className="forPage__label">Getting started</span>
          <h2 id="how-it-works" className="forPage__big">How it works</h2>
          <ol className="forPage__cards">
            {steps.map((step, index) => (
              <li key={step.title} className="forPage__stepCard">
                <span className="forPage__num" data-aos="zoom-in" data-aos-delay={index * 100} aria-hidden="true">{index + 1}</span>
                <h3 className="forPage__cardTitle">{step.title}</h3>
                <p className="forPage__cardText">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="forPage__section forPage__band forPage__side" aria-labelledby="introduce">
          <div className="forPage__bandSide">
            <div className="forPage__formula" data-aos="fade-up">
              <span className="forPage__label">How you earn</span>
              <p className="forPage__formulaSum">
                (Supermarket price − distributor price) × quantity invoiced, for each product, − your share of delivery
                <br />
                <span className="forPage__formulaTotal">= what you earn on each order</span>
              </p>
              <p className="forPage__formulaNote">(a product sold at or below the distributor price earns nothing)</p>
              <p className="forPage__formulaNote">Returned goods reduce the earnings on that order.</p>
            </div>
          </div>
          <div className="forPage__bandText">
            <span className="forPage__label">Earn as the middleman</span>
            <h2 id="introduce" className="forPage__big">Earn by introducing supermarkets</h2>
            <ol className="forPage__earnSteps">
              <li>Register and be approved as a distributor, then call Charis about the supermarket and agree a deal.</li>
              <li>After its first orders, Charis links that branch to you.</li>
              <li>On every new order Charis takes from it after that, while the branch stays linked to you and your account is open, you earn the difference between the supermarket price and the distributor price on each product, times the quantity on the current invoice (what is delivered, less any returns), less the part of the delivery charge Charis sets for you. A product sold to the supermarket at or below the distributor price earns nothing.</li>
              <li>Once the supermarket has paid that invoice in full, Charis calls you on the phone number Charis has confirmed with you and pays your share by bank transfer, cash or cheque.</li>
              <li>See earnings under "My supermarkets" and payouts under "Payouts".</li>
            </ol>
            <div className="forPage__buttons">
              <PageButton to="/contact" outline icon={<FiPhone />}>Call or message Charis</PageButton>
            </div>
          </div>
        </section>

        <section className="forPage__section forPage__side forPage__centre" aria-labelledby="who">
          <h2 id="who" className="forPage__heading">Who can apply</h2>
          <p className="forPage__who">Anyone can become a Charis distributor. Apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket.</p>
        </section>

        <Closing id="ready" text="Ready to start?" to={portalRegister} external>Become a distributor</Closing>
      </main>
      <Footer />
    </div>
  );
}
