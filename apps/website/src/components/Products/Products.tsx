import type { ReactElement } from "react";
import { useAos } from "../../aos";
import syrup1Image from "../../assets/Syrup1.png";
import multiGrain3Image from "../../assets/MultiGrain3.png";
import wholeMeal3Image from "../../assets/WholeMeal3.png";
import oats3Image from "../../assets/Oats3.png";
import datesSeedImage from "../../assets/DatesSeed.png";
import { useNavigate } from "react-router-dom";
import Card from "../Card/Card";
import "./Products.css";

export default function Products(): ReactElement {

  const navigate = useNavigate()
  useAos();

  return (
    <div className="products">
      <div className="products__header" data-aos="fade-right">
        Enjoy healthy and delicious food from Charis
      </div>
      <div className="products__products" data-aos="fade-right">
        Our Products
      </div>
      <div className="products__info" data-aos="fade-right">
        100% Natural and heathy foods with no added sugar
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
          onClick={() => { void navigate("/product/syrup") }}
        />
        <Card
          image={multiGrain3Image}
          width={170}
          height={150}
          marginTop={30}
          marginLeft={130}
          name="Multi Grain Cereal"
          description="100% Whole Grains"
          onClick={() => { void navigate("/product/grain") }}
        />
        <Card
          image={wholeMeal3Image}
          width={170}
          height={150}
          marginTop={30}
          marginLeft={130}
          name="Multi-grain Whole Meal"
          description="100% Whole Meal"
          onClick={() => { void navigate("/product/meal") }}
        />
        <Card
          image={oats3Image}
          width={170}
          height={170}
          marginTop={20}
          marginLeft={130}
          name="Oats Cereal Mix"
          description="100% Natural"
          onClick={() => { void navigate("/product/oats") }}
        />
        <Card
          image={datesSeedImage}
          width={200}
          height={200}
          marginTop={20}
          marginLeft={130}
          name="Dates Seed tea"
          description="100% Date Seed"
          onClick={() => { void navigate("/product/date") }}
        />
    
        <div style={{ width:360, marginLeft:20, marginRight:20 }}></div>
    
      </div>
    </div>
  );
}

