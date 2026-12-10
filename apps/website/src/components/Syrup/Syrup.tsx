import type { ReactElement } from "react";
import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import syrup1Image from "../../assets/Syrup1.webp";
import syrup2Image from "../../assets/Syrup2.webp";
import "./Syrup.css";

export default function Syrup(): ReactElement {
  useAos();

  return (
    <div className="syrup">
      <div className="syrup__headerContent">
        <div className="headerMobileImageContainer">
          <img
            src={syrup1Image}
            alt="Bottle of Charis Premium Date Fruit Syrup"
            className="syrup__headerImage syrup__headerImageMobile"
            data-aos="fade-left"
          />
        </div>
        <div className="syrup__headerContentCircle"></div>
        <div className="syrup__headerContentLeft">
          <h1 className="syrup__headerContentName">
            Premium Date Fruit Syrup
          </h1>
          <p className="syrup__headerContentText">
            Charis foods premium dates fruit syrup is 100% natural and extracted
            from premium quality dates.
          </p>
          <a
            href="#syrupContent"
            style={{ textDecoration: "none", cursor: "pointer" }}
          >
            <div className="syrup__headerButton" data-aos="fade-up">
              <div className="syrup__headerIcon"></div>
              <span className="syrup__headerButtonText">Learn more</span>
            </div>
          </a>
        </div>
        <img
          src={syrup1Image}
          alt="Bottle of Charis Premium Date Fruit Syrup"
          className="syrup__headerImage"
          data-aos="fade-left"
        />
      </div>
      <div className="syrup__content" id="syrupContent">
        <div className="syrup__contentImage">
          <img
            src={syrup2Image}
            alt=""
            className="syrup__contentImage"
          />
        </div>
        <div className="syrup__contentContent">
          <h2 className="syrup__contentContentTitle">
            About Premium Date Fruit Syrup
          </h2>
          <p className="syrup__contentContentText">
            {`Premium dates fruit syrup is 100% natural, extracted from premium quality dates, a low glycemic sweetener and a good source of calcium and iron. It also strengthens the immune system and is a rich source of potassium. It's the World's most nutrient-dense sweetener, and it is an ideal sweetener for babies.`}
          </p>
          <h2 className="syrup__contentContentTitle">
            Key Benefits
          </h2>
          <p className="syrup__contentContentText">
            100% natural. <br /> No added sugar, and preservatives. <br />{" "}
            Source of calcium and iron. 
          </p>
          <h2 className="syrup__contentContentTitle">
            Directions for use
          </h2>
          <p className="syrup__contentContentText">
            
            Use as directed on the label.<br />Sugar replacement for tea and cereals.<br />Excellent topping for yoghurt and parfait.
          </p>
          <h2 className="syrup__contentContentTitle">
            Safety Information
          </h2>
          <p className="syrup__contentContentText">
            Do not consume if the bottle is swollen
          </p>
          <h2 className="syrup__contentContentTitle">
            Key Ingredients
          </h2>
          <p className="syrup__contentContentText">Dates</p>
          <ProductWhere />
        </div>
      </div>
    </div>
  );
}

