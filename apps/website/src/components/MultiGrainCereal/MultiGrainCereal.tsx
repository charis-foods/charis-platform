import type { ReactElement } from "react";
import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import multiGrain1Image from "../../assets/MultiGrain1.png";
import multiGrain2Image from "../../assets/MultiGrain2.png";
import "./MultiGrainCereal.css";

export default function MultiGrainCereal(): ReactElement {
  useAos();
  return (
    <div className="grain">
      <div className="grain__headerContent">
        <div className="headerMobileImageContainer">
          <img
            src={multiGrain1Image}
            alt="Pack of Charis Multi Grain Cereal"
            className="grain__headerImage grain__headerImageMobile"
            data-aos="fade-left"
          />
        </div>
        <div className="grain__headerContentCircle"></div>
        <div className="grain__headerContentLeft">
          <h1 className="grain__headerContentName" data-aos="fade-up">
            Multi Grain Cereal
          </h1>
          <p className="grain__headerContentText" data-aos="fade-up">
            Charis foods premium dates fruit syrup is 100% natural and extracted
            from premium quality dates.
          </p>
          <a href="#grainContent" style={{ textDecoration: "none", cursor: "pointer" }}>
            <div className="grain__headerButton" data-aos="fade-up">
              <div className="grain__headerIcon"></div>
              <span className="grain__headerButtonText">Learn more</span>
            </div>
          </a>
        </div>
        <img
          src={multiGrain1Image}
          alt="Pack of Charis Multi Grain Cereal"
          className="grain__headerImage"
          data-aos="fade-left"
        />
      </div>
      <div className="grain__content" id="grainContent">
        <div className="grain__contentImage">
          <img
            src={multiGrain2Image}
            alt=""
            className="grain__contentImage"
          />
        </div>
        <div className="grain__contentContent">
          <h2 className="grain__contentContentTitle" data-aos="fade-up">
            About Multi Grain Cereal
          </h2>
          <p className="grain__contentContentText" data-aos="fade-up">
            {`Multigrain is a cereal that gives value.
It is a natural healthy cereal for Children from six months to adulthood and a sugar-free energy booster meal.  

It contains a blend of millet, sorghum, maize, green banana, soybean, almonds nuts, and groundnuts.

Multigrain cereal is rich in fibre and consists of protein, iron, magnesium, potassium, carbohydrate, vitamin B6 and Vitamin B12, among others.`}
          </p>
          <h2 className="grain__contentContentTitle" data-aos="fade-up">
            Key Benefits
          </h2>
          <p className="grain__contentContentText" data-aos="fade-up">
            100% natural <br />
            Zero sugar <br />
            Zero preservatives <br />
          </p>
          <h2 className="grain__contentContentTitle" data-aos="fade-up">
            Directions for user
          </h2>
          <p className="grain__contentContentText" data-aos="fade-up">
            Use as directed on the label.
          </p>

          <h2 className="grain__contentContentTitle" data-aos="fade-up">
            Key Ingredients
          </h2>
          <p className="grain__contentContentText" data-aos="fade-up">
            Guinea corn, Millet, Soybeans, Craysfish, Groundnut, Almond nuts and
            Green banana
          </p>
          <ProductWhere product="Multi Grain Cereal" />
        </div>
      </div>
    </div>
  );
}

