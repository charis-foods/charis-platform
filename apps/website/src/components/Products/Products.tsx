import type { ReactElement } from "react";
import syrup1Image from "../../assets/Syrup1.webp";
import multiGrain3Image from "../../assets/MultiGrain3.webp";
import wholeMeal3Image from "../../assets/WholeMeal3.webp";
import oats3Image from "../../assets/Oats3.webp";
import datesSeedImage from "../../assets/DatesSeed.webp";
import Card from "../Card/Card";
import "./Products.css";

export default function Products(): ReactElement {
  return (
    <div className="products">
      <div className="products__header">
        Enjoy healthy and delicious food from Charis
      </div>
      <h2 className="products__products">
        Our Products
      </h2>
      <div className="products__info">
        100% Natural and healthy foods with no added sugar
      </div>
      
      <div className="cards">
        <Card
          image={syrup1Image}
          width={170}
          height={170}
          marginTop={20}
          marginLeft={30}
          name="Premium Date Fruit Syrup"
          description="100% Natural"
          to="/product/syrup"
        />
        <Card
          image={multiGrain3Image}
          width={170}
          height={150}
          marginTop={30}
          marginLeft={130}
          name="Multi Grain Cereal"
          description="100% Whole Grains"
          to="/product/grain"
        />
        <Card
          image={wholeMeal3Image}
          width={170}
          height={150}
          marginTop={30}
          marginLeft={130}
          name="Multi Grain Whole Meal"
          description="100% Whole Meal"
          to="/product/meal"
        />
        <Card
          image={oats3Image}
          width={170}
          height={170}
          marginTop={20}
          marginLeft={130}
          name="Oats Cereal Mix"
          description="100% Natural"
          to="/product/oats"
        />
        <Card
          image={datesSeedImage}
          width={200}
          height={200}
          marginTop={20}
          marginLeft={130}
          name="Dates Seed Tea"
          description="100% Date Seed"
          to="/product/date"
        />
    
        <div style={{ width:360, marginLeft:20, marginRight:20 }}></div>
    
      </div>
    </div>
  );
}

