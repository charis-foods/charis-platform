import syrup1Image from "../../assets/Syrup1.webp";
import oats1Image from "../../assets/Oats1.webp";
import homeImage1Image from "../../assets/HomeImage1.jpg";
import homeImage2Image from "../../assets/HomeImage2.webp";
import ladyWithABabyImage from "../../assets/LadyWithABaby.webp";
import { useRef, useState, type ReactElement } from "react";
import "./Home.css";
import Right from "../../assets/arrowRight.svg";
import Left from "../../assets/arrowLeft.svg";
import { useEffect } from "react";

function Header1(): ReactElement {
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <div className="home__headerImages">
        <img
          src={syrup1Image}
          alt="Bottle of Charis Premium Date Fruit Syrup"
          className="home__headerImage"
        />
        <img
          src={oats1Image}
          alt="Pack of Charis Oats Cereal Mix"
          className="home__headerImage"
        />
      </div>
      <img
        src={homeImage1Image}
        alt="A girl smiling over a bowl of cereal at breakfast"
        className="home__image"
      />
    </div>
  );
}

function Header2(): ReactElement {
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <div className="home__headerImages home__headerImages2">
        <img
          src={syrup1Image}
          alt="Bottle of Charis Premium Date Fruit Syrup"
          className="home__headerImage home__headerImage2"
        />
        <img
          src={oats1Image}
          alt="Pack of Charis Oats Cereal Mix"
          className="home__headerImage home__headerImage1"
        />
      </div>
      <img
        src={homeImage2Image}
        alt="A father and his young son eating breakfast together"
        className="home__image"
      />
    </div>
  );
}

export default function Home(): ReactElement {
  const [active, setActive] = useState(1);
  const previous = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const handoff = useRef<HTMLButtonElement | null>(null);
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [stopped, setStopped] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = (): void => { if (media.matches) setStopped(true) };
    media.addEventListener("change", changed);
    return () => { media.removeEventListener("change", changed) };
  }, []);

  const show = (slide: number): void => {
    const focused = document.activeElement;
    if (slide === 1 && focused === previous.current) handoff.current = next.current;
    if (slide === 3 && focused === next.current) handoff.current = previous.current;
    setActive(slide);
  };

  useEffect(() => {
    handoff.current?.focus();
    handoff.current = null;
  }, [active]);

  useEffect(() => {
    if (stopped || pointerInside || focusInside) return;
    const intervalId = setInterval(() => {
      show(active < 3 ? active + 1 : 1);
    }, 5000);
    return () => { clearInterval(intervalId) };
  }, [active, stopped, pointerInside, focusInside]);

  return (
    <div
      className="home"
      onPointerEnter={() => { setPointerInside(true) }}
      onPointerLeave={() => { setPointerInside(false) }}
      onFocus={() => { setFocusInside(true) }}
      onBlur={(e) => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setFocusInside(false) }}
    >
      <h1 className="home__visuallyHidden">Charis Foods: functional and wholesome foods</h1>
      <div className="arrows">
        <div className="arrowsContainer">
          <button
            ref={previous}
            type="button"
            className="left__arrow"
            aria-label="Previous picture"
            disabled={active === 1}
            onClick={() => { setStopped(true); show(active - 1) }}
          >
            <img src={Left} alt="" />
          </button>
          <button
            ref={next}
            type="button"
            className="right__arrow"
            aria-label="Next picture"
            disabled={active === 3}
            onClick={() => { setStopped(true); show(active + 1) }}
          >
            <img src={Right} alt="" />
          </button>
        </div>
      </div>
      <div className="home__imageContainer">
        <div className={active === 1 ? "slide active" : "slide"} inert={active !== 1} aria-hidden={active !== 1}>
          <Header1 />
        </div>
        <div className={active === 2 ? "slide active" : "slide"} inert={active !== 2} aria-hidden={active !== 2}>
          <Header2 />
        </div>
        <div className={active === 3 ? "slide slide--text active" : "slide slide--text"} inert={active !== 3} aria-hidden={active !== 3}>
          <div className="header3">
            <div className="header3__headerContent">
              <div className="header3__headerContentCircle"></div>
              <div className="header3__headerContentLeft">
                <h2 className="header3__headerContentName">
                  Functional and wholesome foods
                </h2>
                <p className="header3__headerContentText">
                  100% Natural and healthy foods with no added sugar
                </p>
                <a href="#products" style={{ textDecoration: "none" }} data-bottom-cta="">
                  <div className="header3__headerButton">
                    <div className="header3__headerIcon"></div>
                    <span className="header3__headerButtonText">
                      View our products
                    </span>
                  </div>
                </a>
              </div>
              <img
                src={ladyWithABabyImage}
                alt="A smiling mother holding her young son"
                className="header3__headerImage"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="home__mobile">
        <img
          src={ladyWithABabyImage}
          alt="A smiling mother holding her young son"
          className="home__mobileImage"
        />
        <div className="home__mobileHeaderText">
          Enjoy functional and wholesome foods
        </div>
        <a href="#products" style={{ textDecoration: "none" }} data-bottom-cta="">
          <div className="header3__headerButton">
            <div className="header3__headerIcon"></div>
            <span className="header3__headerButtonText">View our products</span>
          </div>
        </a>
      </div>
    </div>
  );
}

