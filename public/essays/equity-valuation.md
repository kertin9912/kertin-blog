---
title: "Stock Valuation: How Do You Determine What a Company's Shares Are Really Worth?"
slug: "equity-valuation"
date: "2023-06-01"
language: "en"
topics: [valuation]
canonical: "https://kertin-blog.kkertin1214.workers.dev/essays/equity-valuation"
summary: "Understanding Equity Valuation — From Discounted Cash Flow to Free Cash Flow"
---

# Stock Valuation: How Do You Determine What a Company's Shares Are Really Worth?

Investing in stocks is essentially paying a sum of money today to purchase the right to the economic value a business will create in the future.

But there is a very core question here:

**What exactly should determine a company's share price?**

Is it the company's revenue? Net profit? Earnings per share (EPS)? Free cash flow (FCF)? Or the growth expectations for the next ten years?

Why are some companies still considered expensive even with a P/E of only 10x, while some technology companies have P/Es as high as 40–50x and investors are still willing to buy?

Why, when Nvidia's profits are already astonishing, does the market still need to keep raising its future earnings forecasts in order to support a higher share price?

To understand these questions, one first needs to establish a complete stock valuation framework.

Stock valuation is not about finding a magic formula, but about estimating the economic value a company will create in the future through different mathematical models.

## I. The Three Major Systems of Stock Valuation

From a finance perspective, mainstream stock valuation models can be divided into three major categories.

Category One

**Present Value Models — Cash Flow Discounting**

By forecasting the cash flows a company will be able to generate in the future, and then discounting those cash flows to today's value.

- DCF: Discounted Cash Flow
- DDM: Dividend Discount Model
- FCFF / FCFE: Free cash flow valuation

Category Two

**Relative Valuation**

By comparing the market pricing of similar companies, judge whether the target company's share price is reasonable.

- P/E: Price-to-Earnings ratio
- P/S: Price-to-Sales ratio
- P/B: Price-to-Book ratio
- EV/EBITDA: Enterprise Value multiple
- EV/Sales: Enterprise Value / Revenue

Category Three

**Asset-Based Valuation**

By estimating the value of a company's assets and deducting liabilities, calculate the value of shareholders' equity.

- NAV: Net Asset Value
- Liquidation Value: liquidation value
- RNAV: Revalued Net Asset Value

These three types of models answer different questions:

- Discounted cash flow: How much money can this company create in the future?
- Relative valuation: How much is the market willing to pay for similar companies?
- Asset valuation: If the company's assets and liabilities are recalculated, how much is it really worth?

For most listed companies with going-concern ability, the first and second categories are especially important. The CFA Institute also uses these three categories as the main framework for estimating the intrinsic value of stocks.

## II. DCF: Discounted Cash Flow Model

### 1. Why Is Future Money Not Equal to Today's Money?

Suppose there are two options:

- Receive $100 today.
- Receive $100 in five years.

Most people would choose to receive the money today.

The reason is simple: money today can be invested and can generate returns, and the future also involves inflation, default, and uncertainty.

Therefore, finance introduces an important concept:

**Time Value of Money.**

Future cash flows need to be converted into today's Present Value using a Discount Rate.

Formula:

$$
PV=\frac{FV}{(1+r)^n}
$$

Where:

- PV: Present Value.
- FV: Future Value.
- r: discount rate.
- n: time period.

For example, suppose you can receive $100 in five years, with a discount rate of 10%:

$$
PV=\frac{100}{(1.1)^5}=62.09
$$

That is, at a required return of 10%, $100 received in five years is worth only about $62.09 today.

This is the foundation of the entire DCF valuation system.

### 2. How Is DCF Applied to Stock Valuation?

Suppose a company can generate free cash flow every year in the future.

We can discount each future year's cash flow separately and then add them together:

$$
V=\sum_{t=1}^{n}\frac{CF_t}{(1+r)^t}
$$

Where:

- V: the value of the company or equity, depending on the definition of cash flow used.
- CF: future cash flow.
- r: discount rate.

Here is a very important insight:

**The value of a stock is essentially the present value of all future economic benefits attributable to shareholders.**

But a company's future cash flows cannot be forecast precisely indefinitely.

Therefore, practical valuation is usually divided into two stages:

1. Explicit Forecast Period, usually the next 5–10 years.
2. Terminal Value, representing the value of the company's remaining operating period after the explicit forecast period.

**Basic Structure of DCF Valuation**

1. **Forecast future cash flows**

   Forecast Year 1 → Year 5 / Year 10

2. **Discount year by year**

   Convert each year's cash flow into today's value.

3. **Calculate Terminal Value**

   Estimate the company's long-term value after the end of the explicit forecast period.

4. **Discount the terminal value and add it up**

   Obtain the company's overall value, then adjust for items such as debt and cash.

### 3. Terminal Value: Why Is Terminal Value So Important?

A company cannot suddenly stop operating after the forecast period ends.

Therefore, it is necessary to estimate all cash flows after the forecast period.

The most commonly used method is the Gordon Growth Model:

$$
TV_n=\frac{FCF_{n+1}}{r-g}
$$

Where:

- FCF: free cash flow for the next year.
- r: discount rate.
- g: long-term stable growth rate.

For example:

Suppose a company's free cash flow reaches $10 billion in Year 5, and is expected to grow at 3% over the long term thereafter, with a discount rate of 9%.

Year 6 cash flow:

$$
FCF_6=100\times1.03=103
$$

Terminal value:

$$
TV_5=\frac{103}{9\%-3\%} =171.67\text{ billion USD}
$$

Note that this $171.67 billion is the value at the end of Year 5 and still needs to be discounted back to today.

This also explains why the DCF valuations of many technology companies are extremely sensitive to the long-term growth rate.

If most of a company's value comes from Terminal Value, then even a change of just 1 percentage point in the long-term growth rate may cause a large change in the final valuation.

It should be noted that the perpetual growth rate must be lower than the discount rate and should be consistent with the long-term economic growth conditions of a mature company.

## III. FCF: Free Cash Flow Valuation Method

This is the part I think is most worth studying in depth.

Because revenue and net profit do not equal the cash a business actually generates.

A company's profit can look great, but if it needs to keep investing large amounts of capital to sustain growth, the cash ultimately available for shareholder returns may be far lower than net profit.

### 1. What Is Free Cash Flow?

Free Cash Flow, abbreviated as FCF.

Simply put:

**The cash remaining after a business maintains normal operations and completes necessary capital reinvestment.**

A commonly used simplified formula is:

$$
FCF=CFO-CapEx
$$

Where:

- CFO: Cash Flow from Operations.
- CapEx: Capital Expenditures.

For example:

| Item           | Amount    |
| -------------- | ------- |
| Revenue       | $1,000M |
| Net Profit         | $200M   |
| Operating Cash Flow CFO | $300M   |
| Capital Expenditures CapEx | $100M   |
| Free Cash Flow FCF | $200M   |

Although this company's net profit is $200 million, the free cash flow actually left over is also $200 million.

If capital expenditures increase to $250 million, even if profit does not change, free cash flow will become $50 million.

This shows that profit growth and cash flow growth are not always consistent.

### 2. FCFF and FCFE: Two Easily Confused Concepts

There are two main forms of free cash flow valuation:

|              | FCFF                   | FCFE                     |
| ------------ | ---------------------- | ------------------------ |
| Full name         | Free Cash Flow to Firm | Free Cash Flow to Equity |
| Cash belongs to     | All capital providers         | Common shareholders               |
| Whether interest is deducted | Not deducted                 | Debt interest already considered           |
| Discount rate       | WACC                   | Cost of Equity           |
| Final result     | Enterprise Value       | Equity Value             |

**FCFF: Free Cash Flow to Firm**

It measures the cash a business can provide to creditors and shareholders after paying operating costs, taxes, and necessary reinvestment.

Common formula:

$$
FCFF=EBIT(1-T)+D\&A-CapEx-\Delta NWC
$$

Where:

- EBIT: earnings before interest and taxes.
- T: effective tax rate.
- D&A: depreciation and amortization.
- CapEx: capital expenditures.
- ΔNWC: increase in net working capital.

**FCFE: Free Cash Flow to Equity**

It measures the cash that truly belongs to shareholders after deducting debt-related cash flows.

$$
FCFE=FCFF-Interest(1-T)+Net\ Borrowing
$$

It can also start from operating cash flow:

$$
FCFE=CFO-CapEx+Net\ Borrowing
$$

Both methods can be used, but the treatment of accounting items and financing items must be consistent.

### 3. Why Does FCFF Use WACC for Discounting?

WACC stands for Weighted Average Cost of Capital.

A company's sources of funds usually include:

- Equity: equity financing.
- Debt: debt financing.

Both have their own cost of capital.

WACC is the comprehensive financing cost calculated by weighting them according to the capital structure:

$$
WACC= \frac{E}{D+E}R_e+ \frac{D}{D+E}R_d(1-T)
$$

Where:

- E: market value of equity.
- D: market value of debt.
- Re: cost of equity.
- Rd: cost of debt.
- T: tax rate.

For example:

Assume the company's capital structure is 80% equity and 20% debt, the cost of equity is 10%, the cost of debt is 5%, and the tax rate is 25%.

$$
WACC=80\%\times10\%+ 20\%\times5\%\times(1-25\%)
$$

$$
WACC=8.75\%
$$

This means the company's overall cost of capital is about 8.75%.

Why does this matter?

Because the cash flow generated by the business needs to satisfy the capital return requirements of both creditors and shareholders.

Therefore:

- FCFF must be discounted using WACC.
- FCFE must be discounted using the cost of equity.

They cannot be mixed.

### 4. From Enterprise Value to Value Per Share

This step is very important, and it is also something many beginners easily overlook.

What you get by discounting FCFF is Enterprise Value (EV), not stock market capitalization.

The complete calculation process:

$$
EV=PV(FCFF)
$$

$$
Equity\ Value=EV-Net\ Debt
$$

Further:

$$
Price\ Per\ Share= \frac{Equity\ Value}{Diluted\ Shares}
$$

Here, Net Debt usually refers to interest-bearing debt minus cash and cash equivalents, and it also needs to be adjusted as appropriate for minority interests, preferred stock, and other non-operating assets.

For example:

| Item         | Amount  |
| ------------ | ----- |
| Enterprise Value EV  | $500B |
| Interest-bearing debt     | $80B |
| Cash         | $30B |
| Net debt       | $50B |
| Equity value     | $450B |
| Total diluted shares | 10B   |
| Intrinsic value per share | $45   |

Therefore, even if a company's EV is $500 billion, it does not mean its common shareholders own $500 billion in equity.

## IV. Other Common Stock Valuation Methods

DCF and FCF are important methods for estimating intrinsic value, but other models are also used in actual investing.

### 1. DDM — Dividend Discount Model

Dividend Discount Model.

The core logic is: the value of a stock equals the present value of all future dividends.

$$
P_0=\sum_{t=1}^{\infty} \frac{D_t}{(1+r)^t}
$$

The most common is the Gordon Growth Model:

$$
P_0=\frac{D_1}{r-g}
$$

Suitable for companies with relatively stable dividend policies, such as banks, insurers, and utilities.

However, for growth companies like Microsoft and Nvidia that favor buybacks and continuous reinvestment, DDM often cannot fully capture the value created by the business.

### 2. P/E — Price to Earnings

Price-to-Earnings ratio.

$$
PE=\frac{Price}{EPS}
$$

For example:

A company's share price is $200 and its EPS is $5:

$$
PE=40
$$

This means investors are willing to pay $40 for every $1 of annual earnings.

Conversely, Earnings Yield:

$$
Earnings\ Yield=\frac{1}{PE}
$$

A 40x PE corresponds to a 2.5% earnings yield.

The advantage of PE is that it is simple and intuitive; the disadvantage is that net profit is affected by accounting treatment, capital structure, tax rates, and cyclical fluctuations.

### 3. EV/EBITDA

The ratio of Enterprise Value to Earnings Before Interest, Taxes, Depreciation, and Amortization.

$$
EV/EBITDA=\frac{Enterprise\ Value}{EBITDA}
$$

This metric is particularly suitable for comparing companies with different capital structures.

But EBITDA does not equal free cash flow, because it does not deduct capital expenditures, working capital needs, and taxes.

For tech companies that need to continuously build data centers on a large scale, looking at EBITDA alone may overestimate their actual cash-generating ability.

### 4. P/S — Price to Sales

Price-to-Sales ratio.

$$
P/S=\frac{Market\ Cap}{Revenue}
$$

Commonly used for:

- Growth companies that are not yet profitable.
- High-growth software companies.
- Early-stage AI companies.

For example, if a company has annual revenue of $10 billion and a market cap of $200 billion, then its P/S is 20x.

But gross margin, future profitability, and cash flow conversion rate must be considered further.

At the same 20x sales, a company with an 80% gross margin and a company with a 20% gross margin have completely different economic value.

### 5. P/B — Price to Book

Price-to-Book ratio.

$$
P/B=\frac{Market\ Cap}{Book\ Value}
$$

Suitable for banks, insurers, and companies where the balance sheet has a significant impact on enterprise value.

However, for tech companies that create much of their value through brands, software, patents, and accumulated technology, book net assets often cannot fully reflect true economic value.

### 6. Asset-Based Valuation

Asset-based valuation.

$$
Equity\ Value=Fair\ Value\ of\ Assets-Liabilities
$$

Commonly used for:

- Real estate companies.
- Investment holding companies.
- Resource companies.
- Companies in restructuring or liquidation.

## V. Why Does the Valuation of the Same Company Keep Changing?

Valuation models are just mathematical tools; what truly determines valuation is the input parameters.

I think four variables are especially important.

### 1. Revenue Growth

The faster a company's future revenue grows, the more likely it is to have the opportunity to generate more cash flow.

But growth does not necessarily mean an increase in value.

If a company keeps investing large amounts of capital to achieve growth, and the return on that capital is lower than the cost of capital, then growth may actually destroy shareholder value.

### 2. Profit Margin

Revenue growth ultimately needs to translate into profit.

For example, suppose two companies both reach $100 billion in future revenue:

- Company A has a net profit margin of 30%, with net profit of $30 billion.
- Company B has a net profit margin of 10%, with net profit of $10 billion.

Even with the same revenue, the economic value can differ enormously.

### 3. Discount Rate

This is one of the most important links between the macroeconomy and stock valuation.

Rising risk-free rates and widening risk premiums usually raise the discount rate, thereby lowering the present value of future cash flows.

Conversely, if interest rates fall and risk premiums narrow, the present value of distant cash flows usually rises.

This is also why long-term growth technology stocks are often particularly sensitive to changes in interest rates.

### 4. Terminal Growth Rate

The long-term growth rate has a very large impact on DCF.

Suppose a company's long-term discount rate is 9%:

| Terminal Growth Rate | Terminal Value Multiple $$1/(r-g)$$ |
| ---------- | -------------------- |
| 2%         | 14.29x               |
| 3%         | 16.67x               |
| 4%         | 20.00x               |
| 5%         | 25.00x               |

As you can see, for every 1 percentage point increase in the terminal growth rate, the terminal value can increase substantially.

Therefore, you must not arbitrarily raise the terminal growth rate just to get the share price you want.

## VI. Taking AI Technology Companies as an Example: Why Do Traditional Valuation Models Easily Fail?

This is the part I think is most worth studying in the context of the current US stock market.

Taking NVIDIA, Microsoft, and Google as examples, they are all technology giants, but their business models and valuation logic differ greatly.

**NVIDIA: High-Speed Growth and Cyclical Capital Expenditure**

The core variables are GPU demand, data center CAPEX, gross margin, the competitive landscape, and customers' return on investment. You need to study both the sustainability of growth and the industry cycle.

**Microsoft: Mature Business and AI Reinvestment**

The cloud business, software subscriptions, AI commercialization, and massive capital expenditure together determine future free cash flow.

**Alphabet: Cash Cow and Options on New Businesses**

Search advertising provides mature cash flow, while the cloud business and AI bring growth opportunities; at the same time, you also need to assess the potential impact of AI on the traditional search business model.

For these companies, I would not use just a single valuation model.

A more reasonable approach is:

1. Use DCF to estimate long-term intrinsic value.
2. Use P/E and EV/EBITDA to compare against market valuation.
3. Use sum-of-the-parts valuation (SOTP) to value different businesses separately.
4. Use scenario analysis to assess different possibilities for AI growth, CAPEX, and profit margins.

Especially for AI companies, you should distinguish between:

- Revenue growth brought by AI CAPEX.
- The reinvestment required by AI CAPEX.
- The depreciation and maintenance costs of AI infrastructure.
- How much free cash flow AI can ultimately translate into.

**Revenue growth is not value creation; only investment returns that exceed the cost of capital truly create shareholder value.**

## VII. The Most Important Tool in Valuation: Sensitivity Analysis

I believe professional investors should not give a company just a single target price.

They should build a Bull Case, a Base Case, and a Bear Case.

For example, suppose a tech company's valuation depends mainly on its free cash flow growth rate over the next five years and the discount rate.

We can build a two-dimensional valuation matrix:

- Horizontal axis: future FCF growth rate.
- Vertical axis: discount rate.
- Output: intrinsic value per share.

This makes it possible to see whether the company's valuation is more sensitive to growth or more sensitive to interest rates.

Especially with AI stocks, a single target price often masks enormous forecast error.

## VIII. Finally: Valuation and Expectations

There is a frequently overlooked issue with stock valuation:

**Even if you correctly judge a company's long-term direction of development, that does not mean you will earn a good investment return.**

Suppose:

- A company's intrinsic value today is $100.
- You buy it at $150.
- Five years later, the company's intrinsic value grows to $200.

Although the company's value doubles, your investment return is only about 33.3%, or an annualized return of about 5.9% over five years.

Therefore, what investors really need to study are three questions:

1. **Business Quality:** Can the business continue to generate cash flow in the future?
2. **Intrinsic Value:** How much are those future cash flows worth today when discounted?
3. **Margin of Safety:** Does the current share price leave enough room for error in your forecasts?

In Buffett and Munger's investment framework, business quality and purchase price must always be considered together.

**A stock is worth the present value of all the cash it will ever generate for its owners.**

A stock's long-term value ultimately depends on how much cash it can generate for its owners, and how much that cash is worth today.
