-- Run after schema.sql. Seeds the 30-day Finance Engineering module; skipped if it already exists.
with m as (
  insert into public.learning_modules (name, position)
  select 'Finance Engineering', 0
  where not exists (select 1 from public.learning_modules where name = 'Finance Engineering' and archived_at is null)
  returning id
)
insert into public.learning_submodules (module_id, title, day_number, position)
select m.id, t.title, t.day, t.day - 1
from m, (values
  (1, 'Time value of money'),
  (2, 'Compounding and discounting'),
  (3, 'Net present value (NPV)'),
  (4, 'Internal rate of return (IRR)'),
  (5, 'Bond pricing and yield'),
  (6, 'Duration and convexity'),
  (7, 'Yield curves and the term structure'),
  (8, 'Discounted cash flow valuation'),
  (9, 'Risk and return'),
  (10, 'Diversification'),
  (11, 'Modern portfolio theory and the efficient frontier'),
  (12, 'CAPM and beta'),
  (13, 'Factor models'),
  (14, 'Options: calls and puts'),
  (15, 'Put-call parity'),
  (16, 'Binomial option pricing'),
  (17, 'Black-Scholes model'),
  (18, 'The Greeks'),
  (19, 'Futures and forwards'),
  (20, 'Interest rate swaps'),
  (21, 'Historical vs implied volatility'),
  (22, 'Monte Carlo simulation'),
  (23, 'Value at Risk (VaR)'),
  (24, 'Credit risk and default probability'),
  (25, 'Order books and market microstructure'),
  (26, 'Algorithmic execution'),
  (27, 'Backtesting a strategy'),
  (28, 'Double-entry ledgers'),
  (29, 'Representing money in code: decimals and rounding'),
  (30, 'KYC and AML basics')
) as t(day, title);
