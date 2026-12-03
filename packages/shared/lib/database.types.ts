
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admin_notifications": {
                  Row: {
                    "created_at": string,"distributor_id": string | null,"id": number,"order_id": string | null,"read_at": string | null,"read_by": string | null,"title": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at": string,"distributor_id"?: string | null,"id"?: never,"order_id"?: string | null,"read_at"?: string | null,"read_by"?: string | null,"title": string,"type": string
                  }
                  Update: {
                    "created_at"?: string,"distributor_id"?: string | null,"id"?: never,"order_id"?: string | null,"read_at"?: string | null,"read_by"?: string | null,"title"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_notifications_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "admin_notifications_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "admin_notifications_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "admin_notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "admin_notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "admin_notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"admins": {
                  Row: {
                    "activated_at": string | null,"display_name": string,"email": string,"enrolment_opened_at": string | null,"factor_id": string | null,"removed_at": string | null,"removed_by": string | null,"role": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activated_at"?: string | null,"display_name": string,"email": string,"enrolment_opened_at"?: string | null,"factor_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"role"?: string,"status": string,"user_id": string
                  }
                  Update: {
                    "activated_at"?: string | null,"display_name"?: string,"email"?: string,"enrolment_opened_at"?: string | null,"factor_id"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"role"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cart_items": {
                  Row: {
                    "cart_id": string,"id": string,"qty": number,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cart_id": string,"id"?: string,"qty": number,"variant_id": string
                  }
                  Update: {
                    "cart_id"?: string,"id"?: string,"qty"?: number,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_items_cart_id_fkey"
      columns: ["cart_id"]
isOneToOne: false
      referencedRelation: "carts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cart_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"carts": {
                  Row: {
                    "distributor_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "distributor_id": string,"id"?: string
                  }
                  Update: {
                    "distributor_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "carts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "carts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "carts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_completions": {
                  Row: {
                    "completed_at": string,"completed_by": string,"correction_reason": string | null,"delivered_on": string,"id": string,"order_id": string,"received_by": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at": string,"completed_by": string,"correction_reason"?: string | null,"delivered_on": string,"id"?: string,"order_id": string,"received_by"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "completed_at"?: string,"completed_by"?: string,"correction_reason"?: string | null,"delivered_on"?: string,"id"?: string,"order_id"?: string,"received_by"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_completions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_completions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "delivery_completions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "delivery_completions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_completions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "delivery_completions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_schedules": {
                  Row: {
                    "customer_note": string | null,"delivery_date": string,"id": string,"order_id": string,"reason": string | null,"set_at": string,"set_by": string,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "customer_note"?: string | null,"delivery_date": string,"id"?: string,"order_id": string,"reason"?: string | null,"set_at": string,"set_by": string,"voided_at"?: string | null
                  }
                  Update: {
                    "customer_note"?: string | null,"delivery_date"?: string,"id"?: string,"order_id"?: string,"reason"?: string | null,"set_at"?: string,"set_by"?: string,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_schedules_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_schedules_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "delivery_schedules_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "delivery_schedules_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_schedules_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "delivery_schedules_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_zones": {
                  Row: {
                    "charge_kobo": number | null,"enabled": boolean,"id": string,"location_id": number | null,"state": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "charge_kobo"?: number | null,"enabled"?: boolean,"id"?: string,"location_id"?: number | null,"state": string,"version"?: number
                  }
                  Update: {
                    "charge_kobo"?: number | null,"enabled"?: boolean,"id"?: string,"location_id"?: number | null,"state"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_zones_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    }
                  ]
                },"distributor_events": {
                  Row: {
                    "actor_id": string | null,"at": string,"data": NonNullable<Json>,"distributor_id": string,"id": number,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"at": string,"data": NonNullable<Json>,"distributor_id": string,"id"?: never,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"at"?: string,"data"?: NonNullable<Json>,"distributor_id"?: string,"id"?: never,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "distributor_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "distributor_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"distributor_reviews": {
                  Row: {
                    "at": string,"by": string,"customer_message": string | null,"distributor_id": string,"id": number,"internal_note": string | null,"outcome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"by": string,"customer_message"?: string | null,"distributor_id": string,"id"?: never,"internal_note"?: string | null,"outcome": string
                  }
                  Update: {
                    "at"?: string,"by"?: string,"customer_message"?: string | null,"distributor_id"?: string,"id"?: never,"internal_note"?: string | null,"outcome"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "distributor_reviews_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_reviews_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "distributor_reviews_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"distributors": {
                  Row: {
                    "approval_status": string,"business_name": string,"contact_name": string,"created_at": string,"dealer_ref": string,"delivery_address": string,"email": string,"id": string,"location_id": number,"phone": string,"status_message": string | null,"terms_accepted_at": string,"terms_version": string,"updated_at": string,"user_id": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_status"?: string,"business_name": string,"contact_name": string,"created_at": string,"dealer_ref"?: string,"delivery_address": string,"email": string,"id"?: string,"location_id": number,"phone": string,"status_message"?: string | null,"terms_accepted_at": string,"terms_version": string,"updated_at": string,"user_id"?: string | null,"version"?: number
                  }
                  Update: {
                    "approval_status"?: string,"business_name"?: string,"contact_name"?: string,"created_at"?: string,"dealer_ref"?: string,"delivery_address"?: string,"email"?: string,"id"?: string,"location_id"?: number,"phone"?: string,"status_message"?: string | null,"terms_accepted_at"?: string,"terms_version"?: string,"updated_at"?: string,"user_id"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "distributors_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributors_terms_version_fkey"
      columns: ["terms_version"]
isOneToOne: false
      referencedRelation: "terms_versions"
      referencedColumns: ["version"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "adjustment_kobo": number,"adjustment_reason": string | null,"bank_snapshot": NonNullable<Json>,"id": string,"issued_at": string,"issued_by": string | null,"order_id": string,"pdf_ready_at": string | null,"pdf_sha256": string | null,"pdf_status": string,"reason": string | null,"received_at_issue_kobo": number,"superseded_at": string | null,"total_kobo": number,"version_no": number
                  }
                  ComputedFields: never
                  Insert: {
                    "adjustment_kobo"?: number,"adjustment_reason"?: string | null,"bank_snapshot": NonNullable<Json>,"id"?: string,"issued_at": string,"issued_by"?: string | null,"order_id": string,"pdf_ready_at"?: string | null,"pdf_sha256"?: string | null,"pdf_status"?: string,"reason"?: string | null,"received_at_issue_kobo"?: number,"superseded_at"?: string | null,"total_kobo": number,"version_no": number
                  }
                  Update: {
                    "adjustment_kobo"?: number,"adjustment_reason"?: string | null,"bank_snapshot"?: NonNullable<Json>,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"order_id"?: string,"pdf_ready_at"?: string | null,"pdf_sha256"?: string | null,"pdf_status"?: string,"reason"?: string | null,"received_at_issue_kobo"?: number,"superseded_at"?: string | null,"total_kobo"?: number,"version_no"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"locations": {
                  Row: {
                    "city_lga": string,"id": number,"state": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city_lga": string,"id"?: never,"state": string
                  }
                  Update: {
                    "city_lga"?: string,"id"?: never,"state"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_jobs": {
                  Row: {
                    "audience": string,"claimed_at": string | null,"created_at": string,"distributor_id": string | null,"id": string,"last_error": string | null,"order_id": string | null,"order_version": number | null,"original_at": string | null,"payload": NonNullable<Json>,"recipient": string,"replaced_by": string | null,"sent_at": string | null,"seq": number,"source_id": string | null,"status": string,"template": string,"can_resend": boolean | null
                  }
                  ComputedFields: "can_resend"
                  Insert: {
                    "audience": string,"claimed_at"?: string | null,"created_at": string,"distributor_id"?: string | null,"id"?: string,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload": NonNullable<Json>,"recipient": string,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: never,"source_id"?: string | null,"status"?: string,"template": string
                  }
                  Update: {
                    "audience"?: string,"claimed_at"?: string | null,"created_at"?: string,"distributor_id"?: string | null,"id"?: string,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload"?: NonNullable<Json>,"recipient"?: string,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: never,"source_id"?: string | null,"status"?: string,"template"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_jobs_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "notification_jobs_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "notification_jobs_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "admin_unsent_jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "notification_jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"order_closures": {
                  Row: {
                    "at": string,"by": string,"customer_message": string,"id": string,"kind": string,"order_id": string,"reason": string,"reopened_at": string | null,"reopened_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"by": string,"customer_message": string,"id"?: string,"kind": string,"order_id": string,"reason": string,"reopened_at"?: string | null,"reopened_by"?: string | null
                  }
                  Update: {
                    "at"?: string,"by"?: string,"customer_message"?: string,"id"?: string,"kind"?: string,"order_id"?: string,"reason"?: string,"reopened_at"?: string | null,"reopened_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_events": {
                  Row: {
                    "actor_id": string | null,"actor_role": string,"at": string,"data": NonNullable<Json>,"id": number,"order_id": string,"type": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"actor_role": string,"at": string,"data"?: NonNullable<Json>,"id"?: never,"order_id": string,"type": string,"visibility": string
                  }
                  Update: {
                    "actor_id"?: string | null,"actor_role"?: string,"at"?: string,"data"?: NonNullable<Json>,"id"?: never,"order_id"?: string,"type"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": number,"line_total_kobo": number,"order_id": string,"ordering_unit": string,"product_name": string,"qty": number,"unit_price_kobo": number,"units_per_ordering_unit": number,"variant_id": string,"variant_label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"line_total_kobo": number,"order_id": string,"ordering_unit": string,"product_name": string,"qty": number,"unit_price_kobo": number,"units_per_ordering_unit": number,"variant_id": string,"variant_label": string
                  }
                  Update: {
                    "id"?: never,"line_total_kobo"?: number,"order_id"?: string,"ordering_unit"?: string,"product_name"?: string,"qty"?: number,"unit_price_kobo"?: number,"units_per_ordering_unit"?: number,"variant_id"?: string,"variant_label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "attention_category": string | null,"attention_message": string | null,"buyer_snapshot": NonNullable<Json>,"delivered_on": string | null,"delivery_address_snapshot": NonNullable<Json>,"delivery_charge_kobo": number,"delivery_date": string | null,"distributor_id": string,"earliest_delivery_date": string | null,"id": string,"idempotency_key": string,"invoice_number": string,"issued_at": string,"lead_time_basis_applied": string | null,"lead_time_days_applied": number | null,"lead_time_snapshot": NonNullable<Json>,"order_number": string,"payment_confirmed_at": string | null,"request_hash": string,"seller_snapshot": NonNullable<Json>,"status": string,"status_changed_at": string,"subtotal_kobo": number,"total_kobo": number,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "attention_category"?: string | null,"attention_message"?: string | null,"buyer_snapshot": NonNullable<Json>,"delivered_on"?: string | null,"delivery_address_snapshot": NonNullable<Json>,"delivery_charge_kobo": number,"delivery_date"?: string | null,"distributor_id": string,"earliest_delivery_date"?: string | null,"id"?: string,"idempotency_key": string,"invoice_number"?: string,"issued_at": string,"lead_time_basis_applied"?: string | null,"lead_time_days_applied"?: number | null,"lead_time_snapshot": NonNullable<Json>,"order_number"?: string,"payment_confirmed_at"?: string | null,"request_hash": string,"seller_snapshot": NonNullable<Json>,"status"?: string,"status_changed_at": string,"subtotal_kobo": number,"total_kobo": number,"version"?: number
                  }
                  Update: {
                    "attention_category"?: string | null,"attention_message"?: string | null,"buyer_snapshot"?: NonNullable<Json>,"delivered_on"?: string | null,"delivery_address_snapshot"?: NonNullable<Json>,"delivery_charge_kobo"?: number,"delivery_date"?: string | null,"distributor_id"?: string,"earliest_delivery_date"?: string | null,"id"?: string,"idempotency_key"?: string,"invoice_number"?: string,"issued_at"?: string,"lead_time_basis_applied"?: string | null,"lead_time_days_applied"?: number | null,"lead_time_snapshot"?: NonNullable<Json>,"order_number"?: string,"payment_confirmed_at"?: string | null,"request_hash"?: string,"seller_snapshot"?: NonNullable<Json>,"status"?: string,"status_changed_at"?: string,"subtotal_kobo"?: number,"total_kobo"?: number,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_confirmations": {
                  Row: {
                    "confirmed_at": string,"confirmed_by": string,"id": string,"invoice_id": string,"lead_time_basis": string,"lead_time_days": number,"order_id": string,"short_reason": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_at": string,"confirmed_by": string,"id"?: string,"invoice_id": string,"lead_time_basis": string,"lead_time_days": number,"order_id": string,"short_reason"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "confirmed_at"?: string,"confirmed_by"?: string,"id"?: string,"invoice_id"?: string,"lead_time_basis"?: string,"lead_time_days"?: number,"order_id"?: string,"short_reason"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_confirmations_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["invoice_id"]
    },{
      foreignKeyName: "payment_confirmations_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_confirmations_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "my_invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_confirmations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_confirmations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_confirmations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_confirmations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_confirmations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_confirmations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_credits": {
                  Row: {
                    "amount_kobo": number,"at": string,"bank_amount_kobo": number,"bank_checked": boolean,"bank_txn_ref": string | null,"by": string,"correction_reason": string | null,"corrects": string | null,"credit_date": string,"id": string,"manual": boolean,"manual_reason": string | null,"order_id": string,"payer": string | null,"ref_key": string | null,"shared_reason": string | null,"shared_with": (string)[],"similar_reason": string | null,"similar_to": (string)[],"statement_line": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"at": string,"bank_amount_kobo": number,"bank_checked": boolean,"bank_txn_ref"?: string | null,"by": string,"correction_reason"?: string | null,"corrects"?: string | null,"credit_date": string,"id"?: string,"manual": boolean,"manual_reason"?: string | null,"order_id": string,"payer"?: string | null,"ref_key"?: string | null,"shared_reason"?: string | null,"shared_with"?: (string)[],"similar_reason"?: string | null,"similar_to"?: (string)[],"statement_line"?: string | null,"voided_at"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"at"?: string,"bank_amount_kobo"?: number,"bank_checked"?: boolean,"bank_txn_ref"?: string | null,"by"?: string,"correction_reason"?: string | null,"corrects"?: string | null,"credit_date"?: string,"id"?: string,"manual"?: boolean,"manual_reason"?: string | null,"order_id"?: string,"payer"?: string | null,"ref_key"?: string | null,"shared_reason"?: string | null,"shared_with"?: (string)[],"similar_reason"?: string | null,"similar_to"?: (string)[],"statement_line"?: string | null,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_credits_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "payment_credits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_credits_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_credits_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_credits_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_credits_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_credits_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_credits_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_reviews": {
                  Row: {
                    "at": string,"by": string,"customer_message": string | null,"decision": string | null,"id": number,"order_id": string,"outcome": string,"reason": string | null,"reason_category": string | null,"submission_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"by": string,"customer_message"?: string | null,"decision"?: string | null,"id"?: never,"order_id": string,"outcome": string,"reason"?: string | null,"reason_category"?: string | null,"submission_id"?: string | null
                  }
                  Update: {
                    "at"?: string,"by"?: string,"customer_message"?: string | null,"decision"?: string | null,"id"?: never,"order_id"?: string,"outcome"?: string,"reason"?: string | null,"reason_category"?: string | null,"submission_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_reviews_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "payment_submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_submissions": {
                  Row: {
                    "bank_txn_ref": string | null,"id": string,"idempotency_key": string,"note": string | null,"order_id": string,"payer_name": string,"payment_date": string,"reported_amount_kobo": number,"request_hash": string,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_txn_ref"?: string | null,"id"?: string,"idempotency_key": string,"note"?: string | null,"order_id": string,"payer_name": string,"payment_date": string,"reported_amount_kobo": number,"request_hash": string,"submitted_at": string
                  }
                  Update: {
                    "bank_txn_ref"?: string | null,"id"?: string,"idempotency_key"?: string,"note"?: string | null,"order_id"?: string,"payer_name"?: string,"payment_date"?: string,"reported_amount_kobo"?: number,"request_hash"?: string,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_submissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_submissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_submissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_submissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_submissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payment_submissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "available": boolean,"id": string,"label": string,"min_qty": number | null,"ordering_unit": string | null,"product_id": string,"qty_increment": number | null,"units_per_ordering_unit": number | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "available"?: boolean,"id"?: string,"label": string,"min_qty"?: number | null,"ordering_unit"?: string | null,"product_id": string,"qty_increment"?: number | null,"units_per_ordering_unit"?: number | null,"version"?: number
                  }
                  Update: {
                    "available"?: boolean,"id"?: string,"label"?: string,"min_qty"?: number | null,"ordering_unit"?: string | null,"product_id"?: string,"qty_increment"?: number | null,"units_per_ordering_unit"?: number | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "active": boolean,"category": string,"description": string | null,"id": string,"image_path": string | null,"name": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category": string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"name": string,"version"?: number
                  }
                  Update: {
                    "active"?: boolean,"category"?: string,"description"?: string | null,"id"?: string,"image_path"?: string | null,"name"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"refunds": {
                  Row: {
                    "amount_kobo": number,"at": string,"by": string,"id": string,"note": string,"order_id": string,"refund_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"at": string,"by": string,"id"?: string,"note": string,"order_id": string,"refund_date": string
                  }
                  Update: {
                    "amount_kobo"?: number,"at"?: string,"by"?: string,"id"?: string,"note"?: string,"order_id"?: string,"refund_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "bank_account_name": string | null,"bank_account_number": string | null,"bank_name": string | null,"contact_email": string | null,"contact_phone": string | null,"id": number,"lead_time_basis": string,"lead_time_days": number,"notification_recipients": (string)[],"seller_address": string | null,"seller_legal_name": string | null,"seller_rc_number": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_account_name"?: string | null,"bank_account_number"?: string | null,"bank_name"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"id"?: number,"lead_time_basis"?: string,"lead_time_days"?: number,"notification_recipients"?: (string)[],"seller_address"?: string | null,"seller_legal_name"?: string | null,"seller_rc_number"?: string | null,"version"?: number
                  }
                  Update: {
                    "bank_account_name"?: string | null,"bank_account_number"?: string | null,"bank_name"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"id"?: number,"lead_time_basis"?: string,"lead_time_days"?: number,"notification_recipients"?: (string)[],"seller_address"?: string | null,"seller_legal_name"?: string | null,"seller_rc_number"?: string | null,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"settings_history": {
                  Row: {
                    "actor": string,"at": string,"id": number,"new_value": Json | null,"old_value": Json | null,"row_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor": string,"at": string,"id"?: never,"new_value"?: Json | null,"old_value"?: Json | null,"row_id": string,"table_name": string
                  }
                  Update: {
                    "actor"?: string,"at"?: string,"id"?: never,"new_value"?: Json | null,"old_value"?: Json | null,"row_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_notes": {
                  Row: {
                    "at": string,"by": string,"context": string | null,"id": string,"note": string,"order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"by": string,"context"?: string | null,"id": string,"note": string,"order_id": string
                  }
                  Update: {
                    "at"?: string,"by"?: string,"context"?: string | null,"id"?: string,"note"?: string,"order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "staff_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "staff_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "staff_notes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"submission_files": {
                  Row: {
                    "id": string,"mime_type": string,"size_bytes": number,"storage_path": string,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"mime_type": string,"size_bytes": number,"storage_path": string,"submission_id": string
                  }
                  Update: {
                    "id"?: string,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_files_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "payment_submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"terms_versions": {
                  Row: {
                    "published_at": string,"retired_at": string | null,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "published_at": string,"retired_at"?: string | null,"version": string
                  }
                  Update: {
                    "published_at"?: string,"retired_at"?: string | null,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                },"variant_prices": {
                  Row: {
                    "id": string,"price_kobo": number,"variant_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"price_kobo": number,"variant_id": string,"version"?: number
                  }
                  Update: {
                    "id"?: string,"price_kobo"?: number,"variant_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "variant_prices_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: true
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"variant_restrictions": {
                  Row: {
                    "id": string,"variant_id": string,"version": number,"zone_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"variant_id": string,"version"?: number,"zone_id": string
                  }
                  Update: {
                    "id"?: string,"variant_id"?: string,"version"?: number,"zone_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "variant_restrictions_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "variant_restrictions_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "delivery_zones"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "admin_distributor_matches": {
                  Row: {
                    "approval_status": string,"business_name": string,"dealer_ref": string,"distributor_id": string,"other_id": string,"same_address": boolean | null,"same_name": boolean | null,"same_phone": boolean | null,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_money_totals": {
                  Row: {
                    "cancelled_kobo": number | null,"confirmed_kobo": number | null,"placed_kobo": number | null,"refunded_kobo": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_order_list": {
                  Row: {
                    "account_allowed": boolean | null,"attention_category": string | null,"business_name": string | null,"city_lga": string | null,"closure_kind": string | null,"dealer_ref": string | null,"delivered_on": string | null,"delivery_date": string | null,"distributor_id": string,"earliest_delivery_date": string | null,"id": string,"invoice_id": string,"invoice_issued_at": string,"invoice_number": string,"issued_at": string,"order_number": string,"overdue": boolean | null,"owes": string | null,"payable": boolean | null,"payer_name": string | null,"payment_confirmed_at": string | null,"pdf_status": string,"received_kobo": number | null,"refunded_kobo": number | null,"reported_amount_kobo": number | null,"state": string | null,"status": string,"status_changed_at": string,"submitted_at": string | null,"told_not_to_pay": boolean | null,"total_kobo": number,"unseen_receipt": boolean | null,"version": number,"version_no": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_queue_counts": {
                  Row: {
                    "count": number | null,"oldest": string | null,"queue": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_unsent_jobs": {
                  Row: {
                    "audience": string,"can_resend": boolean | null,"claimed_at": string | null,"created_at": string,"distributor_id": string | null,"id": string,"last_error": string | null,"order_id": string | null,"order_version": number | null,"original_at": string | null,"payload": NonNullable<Json>,"recipient": string,"replaced_by": string | null,"sent_at": string | null,"seq": number,"source_id": string | null,"status": string,"template": string
                  }
                  ComputedFields: never
                  Insert: {
                           "audience"?: string | null,"can_resend"?: never,"claimed_at"?: string | null,"created_at"?: string | null,"distributor_id"?: string | null,"id"?: string | null,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload"?: Json | null,"recipient"?: string | null,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: number | null,"source_id"?: string | null,"status"?: string | null,"template"?: string | null
                         }
                        Update: {
                           "audience"?: string | null,"can_resend"?: never,"claimed_at"?: string | null,"created_at"?: string | null,"distributor_id"?: string | null,"id"?: string | null,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload"?: Json | null,"recipient"?: string | null,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: number | null,"source_id"?: string | null,"status"?: string | null,"template"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "notification_jobs_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "notification_jobs_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "notification_jobs_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "notification_jobs_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "admin_unsent_jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "notification_jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"my_balances": {
                  Row: {
                    "balance_kobo": number | null,"invoice_total_kobo": number | null,"order_id": string,"received_kobo": number | null,"refunded_kobo": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_closures": {
                  Row: {
                    "at": string,"confirmed": boolean | null,"customer_message": string,"kind": string,"order_id": string,"receipt_since": boolean | null,"refunded_kobo": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_closures_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"my_deliveries": {
                  Row: {
                    "customer_note": string | null,"delivered_on": string | null,"delivery_date": string | null,"order_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_invoices": {
                  Row: {
                    "adjustment_kobo": number,"adjustment_reason": string | null,"can_download": boolean | null,"id": string,"issued_at": string,"order_id": string,"pdf_status": string,"received_at_issue_kobo": number,"total_kobo": number,"version_no": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"my_order_events": {
                  Row: {
                    "actor": string | null,"at": string,"data": NonNullable<Json>,"id": number,"order_id": string,"type": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_order_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_balances"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_deliveries"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_payment_confirmations"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"my_orders": {
                  Row: {
                    "attention_message": string | null,"delivered_on": string | null,"delivery_date": string | null,"due_kobo": number | null,"earliest_delivery_date": string | null,"id": string,"invoice_number": string,"invoice_total_kobo": number | null,"issued_at": string,"lead_time_days_applied": number | null,"may_report": boolean | null,"order_number": string,"payment_confirmed_at": string | null,"received_kobo": number | null,"refunded_kobo": number | null,"status": string,"version": number,"wording": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_payment_confirmations": {
                  Row: {
                    "confirmed_at": string,"earliest_delivery_date": string | null,"order_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_profile": {
                  Row: {
                    "approval_status": string,"business_name": string,"city_lga": string,"contact_name": string,"created_at": string,"dealer_ref": string,"delivery_address": string,"email": string,"location_id": number,"phone": string,"state": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "distributors_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    }
                  ]
                },"public_settings": {
                  Row: {
                    "contact_email": string | null,"contact_phone": string | null,"lead_time_days": number
                  }
                  ComputedFields: never
                  Insert: {
                           "contact_email"?: string | null,"contact_phone"?: string | null,"lead_time_days"?: number | null
                         }
                        Update: {
                           "contact_email"?: string | null,"contact_phone"?: string | null,"lead_time_days"?: number | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "add_staff_note":
{ Args: { "note": string,"note_id": string,"order_id": string }; Returns: boolean
                           },
"admin_account_allowed":
{ Args: { "id": string }; Returns: boolean
                           },
"approve_distributor":
{ Args: { "customer_message": string,"expected_version": number,"id": string,"internal_note": string }; Returns: Json
                           },
"approved_distributor_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"bank_account_ready":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"can_make_invoice_pdf":
{ Args: { "id": string }; Returns: boolean
                           },
"can_read_invoice":
{ Args: { "id": string }; Returns: boolean
                           },
"can_read_receipt":
{ Args: { "file_id": string }; Returns: boolean
                           },
"can_resend":
{ Args: { "j": Omit<Database["public"]['Tables']["notification_jobs"]['Row'], Database["public"]['Tables']["notification_jobs"]['ComputedFields']> }; Returns: boolean
                           },
"cancel_order":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"cart_is_mine":
{ Args: { "cart": string }; Returns: boolean
                           },
"cart_item_allowed":
{ Args: { "cart": string,"variant": string }; Returns: boolean
                           },
"claim_notification_job":
{ Args: { "job_id": string }; Returns: Json
                           },
"close_distributor":
{ Args: { "customer_message": string,"expected_version": number,"id": string,"internal_note": string }; Returns: Json
                           },
"complete_order":
{ Args: { "delivered_on": string,"expected_version": number,"internal_note": string,"order_id": string,"received_by": string }; Returns: Json
                           },
"correct_payment":
{ Args: { "bank_checked": boolean,"credit_id": string,"customer_message": string,"details": Json,"expected_version": number,"manual_reason": string,"reason": string,"shared_reason": string,"shared_with": (string)[],"similar_reason": string,"similar_to": (string)[] }; Returns: Json
                           },
"create_location":
{ Args: { "city_lga": string,"state": string }; Returns: Json
                           },
"create_product":
{ Args: { "fields": Json }; Returns: Json
                           },
"create_variant":
{ Args: { "fields": Json,"product_id": string }; Returns: Json
                           },
"create_zone":
{ Args: { "fields": Json }; Returns: Json
                           },
"current_distributor_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"decline_distributor":
{ Args: { "customer_message": string,"expected_version": number,"id": string,"internal_note": string }; Returns: Json
                           },
"finish_invoice_pdf":
{ Args: { "id": string,"sha256": string }; Returns: boolean
                           },
"finish_notification_job":
{ Args: { "error": string,"job_id": string,"outcome": string }; Returns: boolean
                           },
"flag_payment":
{ Args: { "customer_message": string,"expected_version": number,"internal_note": string,"order_id": string,"reason_category": string }; Returns: Json
                           },
"go_ahead_short":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"invoice_for_pdf":
{ Args: { "id": string }; Returns: Json
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"issue_revised_invoice":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"mark_notification_read":
{ Args: { "id": number }; Returns: boolean
                           },
"my_account_status":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_admin_status":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_attempt":
{ Args: { "key": string,"kind": string,"order_id": string }; Returns: Json
                           },
"my_payment_instructions":
{ Args: { "order_id": string }; Returns: Json
                           },
"notify_can_pay":
{ Args: { "expected_version": number,"order_id": string }; Returns: Json
                           },
"order_money":
{ Args: { "id": string }; Returns: Record<string, unknown>
                           },
"order_wording":
{ Args: { "id": string }; Returns: string
                           },
"place_order":
{ Args: { "idem_key": string,"quote_hash": string }; Returns: Json
                           },
"quote_cart":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"receipt_file":
{ Args: { "file_id": string }; Returns: Json
                           },
"record_payment":
{ Args: { "adjustment_reason": string,"bank_checked": boolean,"credits": Json,"customer_message": string,"decision": string,"expected_version": number,"internal_note": string,"invoice_id": string,"manual_reason": string,"order_id": string,"shared_reason": string,"shared_with": (string)[],"similar_reason": string,"similar_to": (string)[] }; Returns: Json
                           },
"record_refund":
{ Args: { "amount_kobo": number,"close": boolean,"customer_message": string,"expected_version": number,"note": string,"order_id": string,"reason": string,"refund_date": string }; Returns: Json
                           },
"register_distributor":
{ Args: { "profile": Json,"terms_version": string }; Returns: Json
                           },
"remove_admin":
{ Args: { "reason": string,"target": string }; Returns: Json
                           },
"reopen_delivery":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"reopen_distributor":
{ Args: { "customer_message": string,"expected_version": number,"id": string,"internal_note": string }; Returns: Json
                           },
"reopen_order":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"reschedule_delivery":
{ Args: { "customer_note": string,"date": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"resend_notification":
{ Args: { "confirm_possible_duplicate": boolean,"job_id": string }; Returns: Json
                           },
"schedule_delivery":
{ Args: { "customer_note": string,"date": string,"expected_version": number,"order_id": string }; Returns: Json
                           },
"send_test_notification":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"session_is_live":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"set_bank_account":
{ Args: { "bank": string,"expected_version": number,"name": string,"number": string }; Returns: Json
                           },
"set_variant_restriction":
{ Args: { "restricted": boolean,"variant_id": string,"zone_id": string }; Returns: Json
                           },
"submit_payment":
{ Args: { "amount_kobo": number,"bank_ref": string,"file_paths": (string)[],"idem_key": string,"note": string,"order_id": string,"payer": string,"payment_date": string }; Returns: Json
                           },
"update_price":
{ Args: { "expected_version": number,"price_kobo": number,"variant_id": string }; Returns: Json
                           },
"update_product":
{ Args: { "expected_version": number,"fields": Json,"id": string }; Returns: Json
                           },
"update_profile":
{ Args: { "fields": Json }; Returns: Json
                           },
"update_settings":
{ Args: { "expected_version": number,"fields": Json }; Returns: Json
                           },
"update_variant":
{ Args: { "expected_version": number,"fields": Json,"id": string }; Returns: Json
                           },
"update_zone":
{ Args: { "expected_version": number,"fields": Json,"id": string }; Returns: Json
                           },
"void_payment":
{ Args: { "credit_id": string,"customer_message": string,"expected_version": number,"reason": string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
