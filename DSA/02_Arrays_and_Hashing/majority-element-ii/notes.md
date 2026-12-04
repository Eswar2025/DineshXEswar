# Majority Element II

[Problem statement](https://leetcode.com/problems/majority-element-ii/)

## Date

12-10-2026

## Eswar's approach

Count each value in a frequency map. In a second pass, collect the values whose counts are greater than `n / 3`.

## Complexity

- Time is `O(n log n)` in the worst case for the `std::map` updates.
- Extra space is `O(n)` in the worst case for the frequency map.

## Edge cases

- `[1, 2, 1, 2, 1, 2, 3]` returns `[1, 2]`. Both values appear three times.
- `[1, 1, 2, 2, 3, 3]` returns `[]`. Each count equals `n / 3`, so none exceeds the threshold.
