import type { ReactElement } from "react";
import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import datesSeedImage from "../../assets/DatesSeed.png";
import "./Dates.css";

export default function Dates(): ReactElement {
  useAos();
  return (
    <div className="date">
      <div className="date__headerContent">
        <div className="headerMobileImageContainer">
          <img
            src={datesSeedImage}
            alt="Box of Charis Dates Seed Tea"
            className="date__headerImage date__headerImageMobile"
            data-aos="fade-left"
          />
        </div>
        <div className="date__headerContentCircle"></div>
        <div className="date__headerContentLeft">
          <h1 className="date__headerContentName" data-aos="fade-up">
            Dates Seed Tea
          </h1>
          <p className="date__headerContentText" data-aos="fade-up">
            Dates Seed Tea is made from 100% dates and wonder spices such as turmeric, cinnamon and black seed.
          </p>
          <a
            href="#dateContent"
            style={{ textDecoration: "none", cursor: "pointer" }}
          >
            <div className="date__headerButton" data-aos="fade-up">
              <div className="date__headerIcon"></div>
              <span className="date__headerButtonText">Learn more</span>
            </div>
          </a>
        </div>
        <img
          src={datesSeedImage}
          alt="Box of Charis Dates Seed Tea"
          className="date__headerImage"
          data-aos="fade-left"
        />
      </div>
      <div className="date__content" id="dateContent">
        <div className="date__contentImage">
          <img
            src={datesSeedImage}
            alt=""
            className="date__contentImage"
          />
        </div>
        <div className="date__contentContent">
          <h2 className="date__contentContentTitle" data-aos="fade-up">
            About Date Seed Tea
          </h2>
          <p className="date__contentContentText" data-aos="fade-up">
            {`Dates Seed Tea is made from 100% dates and wonder spices such as turmeric, cinnamon and black seed. Date seeds are rich in antioxidants.`}
          </p>
          
          <h2 className="date__contentContentTitle" data-aos="fade-up">
            Directions for use
          </h2>
          <p className="date__contentContentText" data-aos="fade-up">
            Use as directed on the label.
          </p>

          <h2 className="date__contentContentTitle" data-aos="fade-up">
            Key Ingredients
          </h2>
          <p className="date__contentContentText" data-aos="fade-up">
            dates seed, turmeric, black seed, cinnamon
          </p>
          <ProductWhere product="Dates Seed Tea" />
        </div>
      </div>
    </div>
  );
}

