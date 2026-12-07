// @vitest-environment jsdom
import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "./UI";

describe("Button", () => {
  it("renders its label and disabled state", () => {
    render(<Button disabled>Save invoice</Button>);
    expect(screen.getByRole("button", { name: "Save invoice" }).disabled).toBe(true);
  });
});
