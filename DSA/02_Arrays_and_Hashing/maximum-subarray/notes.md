# Maximum Subarray

[Problem statement](https://leetcode.com/problems/maximum-subarray/)

## Eswar's approach

Use [Kadane's algorithm](Kadanes.png) to find the maximum subarray sum. Add each value to the current sum and update the best sum seen so far. If the current sum drops below zero, reset it to zero because carrying a negative sum forward would make any future subarray smaller.

## Complexity

- Time is `O(n)) because the algorithm scans the array once.
- Extra space is `O(1)` because it tracks only the running sum and the best sum.

## Edge case

For `[-8, -3, -6]`, the answer is `-3`. Start the best sum at `INT_MIN` and update it before resetting the running sum.
