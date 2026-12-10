import { useEffect, type ReactElement } from "react";
import { BsArrowRightShort } from "react-icons/bs";
import { MdLocationOn } from "react-icons/md";
import { useAos } from "../aos";
import photo from "../assets/SupermarketsTop.jpg";
import soldNear from "../assets/SoldNear.webp";
import Footer from "../components/Footer/Footer";
import { Closing, PageButton, PageTop } from "../components/ForPages/ForPages";
import ProductsScroller from "../components/ProductsScroller/ProductsScroller";
import { usePageTitle } from "../pageTitle";

const contact = "/contact?type=supermarket";

const steps = [
  { title: "Tell us about your store", text: "Use the Supermarket form on our Contact page." },
  { title: "We call you", text: "We agree products, quantities and payment terms with you." },
  { title: "We deliver", text: "Straight to your branch." },
  { title: "You pay", text: "As agreed, by bank transfer, cash or cheque." },
] as const;

export default function SupermarketsPage(): ReactElement {
  usePageTitle("Stock Charis Foods in your store | Charis Foods");
  useEffect(() => { window.scrollTo(0, 0) }, []);
  useAos();

  return (
    <div className="forPage supermarketsPage">
      <main className="forPage__inner">
        <PageTop
          label="For supermarkets"
          title="Stock Charis Foods in your store"
          lead="Wholesome breakfast and family foods from Charis Foods."
          photo={photo}
          photoPosition="60% 50%"
          buttons={<PageButton to={contact} aos="fade-up" icon={<BsArrowRightShort />}>Contact us about stocking Charis</PageButton>}
        />

        <section className="forPage__products" aria-labelledby="products">
          <ProductsScroller headerText="Our products" heading="h2" headingId="products" headerAos={null} cardAos="fade-right" cardAosStep={100} />
        </section>

        <section className="forPage__section forPage__side forPage__centre" aria-labelledby="supplying">
          <h2 id="supplying" className="forPage__heading">How supplying works</h2>
          <ol className="forPage__supply">
            {steps.map((step, index) => (
              <li key={step.title} className="forPage__supplyCard">
                <span className="forPage__num forPage__supplyNum" aria-hidden="true">{index + 1}</span>
                <h3 className="forPage__cardTitle">{step.title}</h3>
                <p className="forPage__cardText">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="forPage__section forPage__band forPage__side" aria-labelledby="near">
          <div className="forPage__bandSide">
            <img src={soldNear} alt="" className="forPage__soldPicture" data-aos="fade-up" />
          </div>
          <div className="forPage__bandText">
            <span className="forPage__label">Already in stores</span>
            <h2 id="near" className="forPage__big">Already sold near you</h2>
            <p className="forPage__lead">See the supermarkets and stores that sell Charis Foods today.</p>
            <div className="forPage__buttons">
              <PageButton to="/where" outline aos="fade-up" icon={<MdLocationOn />}>Find shops on Where To Buy</PageButton>
            </div>
          </div>
        </section>

        <Closing id="interested" text="Interested? Tell us about your store." to={contact}>Contact us about stocking Charis</Closing>
      </main>
      <Footer />
    </div>
  );
}
