# Drupal Content Type Setup Guide

## Content Type: `calculator_defaults`

Create this content type in Drupal Admin → Structure → Content Types → Add Content Type.

**Machine name:** `calculator_defaults`

### Fields

| Field Label            | Machine Name                  | Type    | Default |
|------------------------|-------------------------------|---------|---------|
| Retirement Age         | field_retirement_age          | Integer | 60      |
| Life Expectancy        | field_life_expectancy         | Integer | 85      |
| Inflation Rate (%)     | field_inflation_rate          | Float   | 6.0     |
| Pre-Retirement Return  | field_pre_retirement_return   | Float   | 12.0    |
| Post-Retirement Return | field_post_retirement_return  | Float   | 8.0     |
| Go-Go Duration (yrs)   | field_go_go_duration          | Integer | 10      |
| Go-Go Multiplier       | field_go_go_multiplier        | Float   | 1.2     |
| Slow-Go Duration (yrs) | field_slow_go_duration        | Integer | 10      |
| Slow-Go Multiplier     | field_slow_go_multiplier      | Float   | 0.8     |
| No-Go Duration (yrs)   | field_no_go_duration          | Integer | 5       |
| No-Go Multiplier       | field_no_go_multiplier        | Float   | 1.3     |

### JSON:API Endpoint

After creating a node of this content type, the data is accessible at:

```
GET /jsonapi/node/calculator_defaults?page[limit]=1
```

### Enable JSON:API

1. Go to Admin → Extend
2. Enable the **JSON:API** module
3. Go to Admin → Configuration → Web Services → JSON:API
4. Set the "Allowed operations" to **Accept all JSON:API create, read, update, and delete operations**
