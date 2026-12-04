# Majority Element

[Problem statement](https://leetcode.com/problems/majority-element/)

## Eswar's approach

Count each value in a frequency map, then scan the map and return the value whose count is greater than `n / 2`. The problem guarantees that this value exists.

## Complexity

- Time is `O(n log n)` in the worst case. Each `std::map` update takes logarithmic time in the number of distinct values.
- Extra space is `O(n)` in the worst case because the map stores one entry per distinct value.

## Edge case

A single-element array such as `[-1]` returns `-1`.

## Dinesh's review

The second pass is linear in the number of distinct values. The first pass determines the worst-case runtime because it updates an ordered map. As a follow-up, try [Boyer–Moore voting](Boyer_Moores.png) for `O(n)` time and `O(1)` extra space.
