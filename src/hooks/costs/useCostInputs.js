import { useState } from "react";
import { rateSurvey } from "@/constants/costs/CarryingCostConstants";

// Inputs shared by every cost view. The price starts near the middle of local
// sale prices; the rate starts at `rateSurvey`.
export function useCostInputs(initialPrice = 300000) {
  const [homePrice, setHomePrice] = useState(initialPrice);
  const [downPercent, setDownPercent] = useState(20);
  const [rate, setRate] = useState(rateSurvey.thirtyYearFixed);
  const [districts, setDistricts] = useState("typical");

  return {
    values: { homePrice, downPercent, rate, districts },
    setHomePrice,
    setDownPercent,
    setRate,
    setDistricts,
  };
}
