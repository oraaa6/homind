<?php

namespace App\Enums;

enum DocumentCategory: string
{
    case Warranty = 'warranty';
    case Policy = 'policy';
    case Invoice = 'invoice';
    case Receipt = 'receipt';
    case InspectionReport = 'inspection_report';
    case Agreement = 'agreement';
    case Manual = 'manual';
    case Other = 'other';
}
