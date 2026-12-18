"use client";

import { Provider } from "react-redux";
import STORE from "../components/redux/store";

const Providers = ({ children }: { children: React.ReactNode }) => {
  return <Provider store={STORE}>{children}</Provider>;
};

export default Providers;
