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

type ProductsScrollerProps = Readonly<{
  headerText: string
  page?: string
  headerAos?: string | null
  cardAos?: string | undefined
  cardAosStep?: number | undefined
  heading?: "span" | "h2"
  headingId?: string | undefined
}>

export default function ProductsScroller({ headerText, page, headerAos = "fade-right", cardAos, cardAosStep, heading = "span", headingId }: ProductsScrollerProps): ReactElement {
  const Heading = heading
  let shown = 0
  const next = (): number | undefined => {
    const delay = cardAosStep === undefined ? undefined : shown * cardAosStep
    shown += 1
    return delay
  }
  const scrollEndRef = useRef<HTMLDivElement>(null)

  const slideLeft = () =>{
    const slider = document.getElementById("slider");
    if (slider !== null) slider.scrollLeft = slider.scrollLeft + 500;
  }

  useAos();

  return (
    <div className="productsScroller">
      <div className="productsScroller__header">
        <Heading className="productsScroller__headerText" id={headingId} data-aos={headerAos ?? undefined}>{headerText}</Heading>
        <button type="button" className="arrowContainer" aria-label="Show more products" aria-controls="slider" data-aos={headerAos ?? undefined} onClick={slideLeft}>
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
            aos={cardAos}
            aosDelay={next()}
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
            aos={cardAos}
            aosDelay={next()}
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
            aos={cardAos}
            aosDelay={next()}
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
            aos={cardAos}
            aosDelay={next()}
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
            aos={cardAos}
            aosDelay={next()}
          />
        )}
        <div ref={scrollEndRef} ></div>
      </div>
    </div>
  );
}

