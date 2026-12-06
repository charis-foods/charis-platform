import { useAos } from "../../aos";
import syrup1Image from "../../assets/Syrup1.png";
import multiGrain3Image from "../../assets/MultiGrain3.png";
import wholeMeal3Image from "../../assets/WholeMeal3.png";
import oats3Image from "../../assets/Oats3.png";
import datesSeedImage from "../../assets/DatesSeed.png";
import "./ProductsScroller.css";
import { BsArrowRightShort } from "react-icons/bs";
import Card from "./Card";
import { useRef, type ReactElement } from "react";

type ProductsScrollerProps = Readonly<{ headerText: string; page?: string }>

export default function ProductsScroller({ headerText, page }: ProductsScrollerProps): ReactElement {
  const scrollEndRef = useRef<HTMLDivElement>(null)

  const slideLeft = () =>{
    const slider = document.getElementById("slider");
    if (slider !== null) slider.scrollLeft = slider.scrollLeft + 500;
  }

  useAos();

  return (
    <div className="productsScroller">
      <div className="productsScroller__header">
        <span className="productsScroller__headerText" data-aos="fade-right">{headerText}</span>
        <button type="button" className="arrowContainer" aria-label="Show more products" aria-controls="slider" data-aos="fade-right" onClick={slideLeft}>
          <BsArrowRightShort aria-hidden="true" />
        </button>
      </div>
      <div className="productsSroller__content" id="slider" >
        {page !== "syrup" && (
          <Card
            image={syrup1Image}
            width={170}
            height={170}
            marginTop={20}
            marginLeft={30}
            name="Premium Date Fruit Syrup"
            description="100% Natural"
            to="/product/syrup"
            mobileImageleft={-30}
          />
        )}
        {page !== "grains" && (
          <Card
            image={multiGrain3Image}
            width={170}
            height={150}
            marginTop={30}
            marginLeft={130}
            name="Multi Grain Cereal"
            description="100% Whole Grains"
            to="/product/grain"
            mobileImageleft={50}
          />
        )}
        {page !== "meal" && (
          <Card
            image={wholeMeal3Image}
            width={170}
            height={150}
            marginTop={30}
            marginLeft={130}
            name="Multi-grain Whole Meal"
            description="100% Whole Meal"
            to="/product/meal"
            mobileImageleft={20}
          />
        )}
        {page !== "oats" && (
          <Card
            image={oats3Image}
            width={170}
            height={170}
            marginTop={20}
            marginLeft={130}
            name="Oats Cereal Mix"
            description="100% Natural"
            to="/product/oats"
            mobileImageleft={20}
          />
        )}
        {page !== "date" && (
          <Card
            image={datesSeedImage}
            width={200}
            height={200}
            marginTop={20}
            marginLeft={130}
            name="Dates Seed tea"
            description="100% Date Seed"
            to="/product/date"
          />
        )}
        <div ref={scrollEndRef} ></div>
      </div>
    </div>
  );
}

