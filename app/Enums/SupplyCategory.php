<?php

namespace App\Enums;

enum SupplyCategory: string
{
    case Food = 'food';
    case Cleaning = 'cleaning';
    case Hygiene = 'hygiene';
    case Health = 'health';
    case Pets = 'pets';
    case Household = 'household';
    case Children = 'children';
    case Garden = 'garden';
    case Other = 'other';
}
