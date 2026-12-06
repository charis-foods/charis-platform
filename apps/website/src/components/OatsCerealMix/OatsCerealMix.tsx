import type { ReactElement } from "react";
import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import oats1Image from "../../assets/Oats1.png";
import oats2Image from "../../assets/Oats2.png";
import "./OatsCerealMix.css";

export default function OatsCerealMix(): ReactElement {

  useAos();
  return (
    <div className="oats">
      <div className="oats__headerContent">
        <div className="headerMobileImageContainer">
          <img
            src={oats1Image}
            alt="Pack of Charis Oats Cereal Mix"
            className="oats__headerImage oats__headerImageMobile"
            data-aos="fade-left"
          />
        </div>
        <div className="oats__headerContentCircle"></div>
        <div className="oats__headerContentLeft">
          <h1 className="oats__headerContentName" data-aos="fade-up">
            Oats Cereal Mix
          </h1>
          <p className="oats__headerContentText" data-aos="fade-up">
            Charis foods premium dates fruit syrup is 100% natural and extracted
            from premium quality dates.
          </p>
          <a href="#oatsContent" style={{ textDecoration: "none", cursor: "pointer" }} >
            <div className="oats__headerButton" data-aos="fade-up">
              <div className="oats__headerIcon"></div>
              <span className="oats__headerButtonText">Learn more</span>
            </div>
          </a>
        </div>
        <img
          src={oats1Image}
          alt="Pack of Charis Oats Cereal Mix"
          className="oats__headerImage"
          data-aos="fade-left"
        />
      </div>
      <div className="oats__content" id="oatsContent">
        <div className="oats__contentImage">
          <img
            src={oats2Image}
            alt=""
            className="oats__contentImage"
          />
        </div>
        <div className="oats__contentContent" >
          <h2 className="oats__contentContentTitle" data-aos="fade-up">
            About Oats Cereal Mix
          </h2>
          <p className="oats__contentContentText" data-aos="fade-up">
            {`All Natural breakfast cereal. A blend of oats, sesame, coconut flakes, cashew nuts, almond nut, flaxseed meal and raisins.`}
          </p>
          <h2 className="oats__contentContentTitle" data-aos="fade-up">
            Key Benefits
          </h2>
          <p className="oats__contentContentText" data-aos="fade-up">
            100% natural <br />
            Zero sugar <br />
            Zero high fructose corn syrup <br />
            Zero preservatives
          </p>
          <h2 className="oats__contentContentTitle" data-aos="fade-up">
            Directions for use
          </h2>
          <p className="oats__contentContentText" data-aos="fade-up">
            As a breakfast cereal <br /> Nibble as a snack <br />Topping for yoghurt
            and ice cream
          </p>

          <h2 className="oats__contentContentTitle" data-aos="fade-up">
            Key Ingredients
          </h2>
          <p className="oats__contentContentText" data-aos="fade-up">
            Oats, nuts , seeds and dried fruits.
          </p>
          <ProductWhere product="Oats Cereal Mix" />
        </div>
      </div>
    </div>
  );
}

