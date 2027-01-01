terraform {
  required_version = ">= 1.6"
}

variable "min_instances" {
  type    = number
  default = 1
}

variable "max_instances" {
  type    = number
  default = 25
}

output "service_name" {
  value = "cato-tax-calc"
}
