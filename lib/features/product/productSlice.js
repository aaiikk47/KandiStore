import { createSlice } from "@reduxjs/toolkit";
import { productDummyData } from "@/assets/assets";

const productSlice = createSlice({
    name: "product",
    initialState: {
        list: productDummyData,
    },
    reducers: {
        setProduct: (state, action) => {
            state.list = action.payload;
        },
        addProduct: (state, action) => {
            state.list.unshift(action.payload);
        },
        updateProduct: (state, action) => {
            const idx = state.list.findIndex((p) => p.id === action.payload.id);
            if (idx !== -1) {
                state.list[idx] = { ...state.list[idx], ...action.payload };
            }
        },
        deleteProduct: (state, action) => {
            state.list = state.list.filter((p) => p.id !== action.payload);
        },
        toggleProductStock: (state, action) => {
            const prod = state.list.find((p) => p.id === action.payload);
            if (prod) {
                prod.inStock = !prod.inStock;
            }
        },
        toggleProductHidden: (state, action) => {
            const prod = state.list.find((p) => p.id === action.payload);
            if (prod) {
                prod.isHidden = !prod.isHidden;
            }
        },
        clearProduct: (state) => {
            state.list = [];
        },
    },
});

export const {
    setProduct,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductStock,
    toggleProductHidden,
    clearProduct,
} = productSlice.actions;

export default productSlice.reducer;
