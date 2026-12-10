import type { ReactElement } from "react";
import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import multiGrain1Image from "../../assets/MultiGrain1.webp";
import multiGrain2Image from "../../assets/MultiGrain2.webp";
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
          <h1 className="grain__headerContentName">
            Multi Grain Cereal
          </h1>
          <p className="grain__headerContentText">
            A cereal made with a blend of grains, nuts and green banana.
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
          <h2 className="grain__contentContentTitle">
            About Multi Grain Cereal
          </h2>
          <p className="grain__contentContentText">
            {`Multigrain is a cereal that gives value.
It is a natural healthy cereal for Children from six months to adulthood and a sugar-free energy booster meal.  

It contains a blend of guinea corn, millet, corn, soybeans, crayfish, groundnuts, almond nuts and green banana.

Multigrain cereal is rich in fibre and consists of protein, iron, magnesium, potassium, carbohydrate, vitamin B6 and Vitamin B12, among others.`}
          </p>
          <h2 className="grain__contentContentTitle">
            Key Benefits
          </h2>
          <p className="grain__contentContentText">
            100% natural <br />
            Zero sugar <br />
            Zero preservatives <br />
          </p>
          <h2 className="grain__contentContentTitle">
            Directions for use
          </h2>
          <p className="grain__contentContentText">
            Use as directed on the label.
          </p>

          <h2 className="grain__contentContentTitle">
            Key Ingredients
          </h2>
          <p className="grain__contentContentText">
            Guinea corn, millet, corn, soybeans, crayfish, groundnuts, almond nuts
            and green banana.
          </p>
          <ProductWhere />
        </div>
      </div>
    </div>
  );
}

