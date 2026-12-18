import { combineReducers, configureStore, Reducer } from "@reduxjs/toolkit";
import authSlice from "./auth-slice";
import batchSlice from "./batch-slice";
import enrollmentSlice from "./enrollment.slice";
import reporteesSlice from "./reportees-slice";
import sessionDatabseSlice from "./session-database-slice";
import websiteSettingSlice from "./websetting-slice";
import storage from "redux-persist/lib/storage"; // localStorage for web
import { persistReducer, persistStore } from "redux-persist";

const persistConfig = {
  key: "root",
  storage,
  whitelist: ["auth", "batches", "enrollment", "webSettings"], // only persist specific reducers
};

const rootReducer = combineReducers({
  auth: authSlice,
  batches: batchSlice,
  enrollment: enrollmentSlice,
  reportees: reporteesSlice,
  sessionDatabaseManager: sessionDatabseSlice,
  webSettings: websiteSettingSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer) as Reducer;

const STORE = configureStore({
  // reducer: {
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware: any) =>
    getDefaultMiddleware({
      serializableCheck: false, // required because redux-persist stores non-serializable objects
    }),
  // },
});

// const STORE = configureStore({
//   reducer: {
//     auth: authSlice,
//     batches: batchSlice,
//   },
// });

export const persistor = persistStore(STORE);

export type RootState = ReturnType<typeof STORE.getState>;
export type AppDispatch = typeof STORE.dispatch;
export type AppStore = typeof STORE;
export default STORE;
