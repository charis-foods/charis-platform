import type { ReactElement } from "react";
import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import oats1Image from "../../assets/Oats1.webp";
import oats2Image from "../../assets/Oats2.webp";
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
          <h1 className="oats__headerContentName">
            Oats Cereal Mix
          </h1>
          <p className="oats__headerContentText">
            A breakfast cereal made with oats, nuts, seeds and dried fruits.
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
          <h2 className="oats__contentContentTitle">
            About Oats Cereal Mix
          </h2>
          <p className="oats__contentContentText">
            {`All Natural breakfast cereal. A blend of oats, sesame, coconut flakes, cashew nuts, almond nut, flaxseed meal and raisins.`}
          </p>
          <h2 className="oats__contentContentTitle">
            Key Benefits
          </h2>
          <p className="oats__contentContentText">
            100% natural <br />
            Zero refined sugar <br />
            Zero high fructose corn syrup <br />
            Zero preservatives
          </p>
          <h2 className="oats__contentContentTitle">
            Directions for use
          </h2>
          <p className="oats__contentContentText">
            As a breakfast cereal <br /> Nibble as a snack <br />Topping for yoghurt
            and ice cream
          </p>

          <h2 className="oats__contentContentTitle">
            Key Ingredients
          </h2>
          <p className="oats__contentContentText">
            Oats, nuts , seeds and dried fruits.
          </p>
          <ProductWhere />
        </div>
      </div>
    </div>
  );
}

