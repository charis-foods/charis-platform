import { useAos } from "../../aos";
import ProductWhere from "../ProductWhere/ProductWhere";
import wholeMeal1Image from "../../assets/WholeMeal1.webp";
import wholeMeal2Image from "../../assets/WholeMeal2.webp";
import "./MultiGrainWholeMeal.css";
import { useRef, type ReactElement } from "react";

export default function MultiGrainWholeMeal(): ReactElement {
  const con = useRef<HTMLDivElement>(null);

  useAos();
  return (
    <div className="wholeMeal">
      <div className="wholeMeal__headerContent">
        <div className="headerMobileImageContainer">
          <img
            src={wholeMeal1Image}
            alt="Pack of Charis Multi Grain Whole Meal"
            className="wholeMeal__headerImage wholeMeal__headerImageMobile"
            data-aos="fade-left"
          />
        </div>
        <div className="wholeMeal__headerContentCircle"></div>
        <div className="wholeMeal__headerContentLeft">
          <h1 className="wholeMeal__headerContentName">
            Multi Grain Whole Meal
          </h1>
          <p className="wholeMeal__headerContentText">
            Multi Grain Whole Meal is a low glycemic swallow alternative made with whole grains, millet, guinea corn and unripe plantain. It is a rich source of fibre, antioxidants, prebiotics, and nutrients.
          </p>
          <a href="#wholeMealContent" style={{ textDecoration: "none", cursor: "pointer" }}>
            <div className="wholeMeal__headerButton" data-aos="fade-up">
              <div className="wholeMeal__headerIcon"></div>
              <span className="wholeMeal__headerButtonText">Learn more</span>
            </div>
          </a>
        </div>
        <img
          src={wholeMeal1Image}
          alt="Pack of Charis Multi Grain Whole Meal"
          className="wholeMeal__headerImage"
          data-aos="fade-left"
        />
      </div>
      <div className="wholeMeal__content" id="wholeMealContent" ref={con}>
        <div className="wholeMeal__contentImage">
          <img
            src={wholeMeal2Image}
            alt=""
            className="wholeMeal__contentImage"
          />
        </div>
        <div className="wholeMeal__contentContent">
          <h2 className="wholeMeal__contentContentTitle">
            About Multi Grain Whole Meal
          </h2>
          <p className="wholeMeal__contentContentText">
            {`Multi Grain Whole Meal is a low glycemic swallow alternative made with whole grains, millet, guinea corn and unripe plantain. It is a rich source of fibre, antioxidants, pre-biotics, and nutrients.`}
          </p>
          <h2 className="wholeMeal__contentContentTitle">
            Key Benefits
          </h2>
          <p className="wholeMeal__contentContentText">
            100 whole grains <br />
            Rich source of pre-biotic fiber <br />
            Rich source of nutrients especially Magnesium, Iron, Calcium etc{" "}
            <br />
            Gluten-free 
          </p>
          <h2 className="wholeMeal__contentContentTitle">
            Directions for use
          </h2>
          <p className="wholeMeal__contentContentText">
            Use as directed on the label.
          </p>

          <h2 className="wholeMeal__contentContentTitle">
            Key Ingredients
          </h2>
          <p className="wholeMeal__contentContentText">
            Millet, sorghum and unripe plantain
          </p>
          <ProductWhere />
        </div>
      </div>
    </div>
  );
}

