
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "blog_author_events": {
                  Row: {
                    "actor_id": string | null,"at": string,"changes": NonNullable<Json>,"id": number,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"at": string,"changes"?: NonNullable<Json>,"id"?: never,"type": string,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"at"?: string,"changes"?: NonNullable<Json>,"id"?: never,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"blog_authors": {
                  Row: {
                    "bio": string,"created_at": string,"name": string,"photo_path": string | null,"role_title": string,"slug": string,"slug_fixed": boolean,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string,"created_at": string,"name": string,"photo_path"?: string | null,"role_title"?: string,"slug": string,"slug_fixed"?: boolean,"updated_at": string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "bio"?: string,"created_at"?: string,"name"?: string,"photo_path"?: string | null,"role_title"?: string,"slug"?: string,"slug_fixed"?: boolean,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "blog_authors_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "admins"
      referencedColumns: ["user_id"]
    }
                  ]
                },"blog_post_events": {
                  Row: {
                    "actor_id": string | null,"at": string,"changes": NonNullable<Json>,"id": number,"post_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"at": string,"changes"?: NonNullable<Json>,"id"?: never,"post_id": string,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"at"?: string,"changes"?: NonNullable<Json>,"id"?: never,"post_id"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"blog_posts": {
                  Row: {
                    "author_id": string | null,"body": string,"cover_alt": string | null,"cover_path": string | null,"created_at": string,"created_by": string | null,"ever_published": boolean,"id": string,"last_published_at": string | null,"published_at": string | null,"slug": string,"status": string,"summary": string | null,"title": string,"topic": string | null,"unpublished_at": string | null,"unpublished_by": string | null,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body"?: string,"cover_alt"?: string | null,"cover_path"?: string | null,"created_at": string,"created_by"?: string | null,"ever_published"?: boolean,"id": string,"last_published_at"?: string | null,"published_at"?: string | null,"slug": string,"status"?: string,"summary"?: string | null,"title": string,"topic"?: string | null,"unpublished_at"?: string | null,"unpublished_by"?: string | null,"updated_at": string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"cover_alt"?: string | null,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"ever_published"?: boolean,"id"?: string,"last_published_at"?: string | null,"published_at"?: string | null,"slug"?: string,"status"?: string,"summary"?: string | null,"title"?: string,"topic"?: string | null,"unpublished_at"?: string | null,"unpublished_by"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "blog_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "blog_authors"
      referencedColumns: ["user_id"]
    }
                  ]
                },"admin_notifications": {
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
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
                },"br_categories": {
                  Row: {
                    "active": boolean,"group_id": string,"id": string,"name": string,"name_key": string,"system": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"group_id": string,"id"?: string,"name": string,"name_key": string,"system"?: string | null,"version"?: number
                  }
                  Update: {
                    "active"?: boolean,"group_id"?: string,"id"?: string,"name"?: string,"name_key"?: string,"system"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "br_categories_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "br_category_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"br_category_groups": {
                  Row: {
                    "id": string,"kind": string,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind": string,"name": string,"sort": number
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"br_change_history": {
                  Row: {
                    "action": string,"after": Json | null,"at": string,"before": Json | null,"by": string,"id": number,"reason": string | null,"row_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"after"?: Json | null,"at": string,"before"?: Json | null,"by": string,"id"?: never,"reason"?: string | null,"row_id": string,"table_name": string
                  }
                  Update: {
                    "action"?: string,"after"?: Json | null,"at"?: string,"before"?: Json | null,"by"?: string,"id"?: never,"reason"?: string | null,"row_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"br_entries": {
                  Row: {
                    "amount_kobo": number,"category_id": string | null,"created_at": string,"created_by": string,"direction": string,"id": string,"interest_kobo": number | null,"kind": string,"loan_id": string | null,"method": string,"note": string | null,"paid_on": string,"payee_id": string | null,"reference": string | null,"request_key": string,"salary_month": string | null,"staff_id": string | null,"version": number,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"category_id"?: string | null,"created_at": string,"created_by": string,"direction": string,"id"?: string,"interest_kobo"?: number | null,"kind": string,"loan_id"?: string | null,"method": string,"note"?: string | null,"paid_on": string,"payee_id"?: string | null,"reference"?: string | null,"request_key": string,"salary_month"?: string | null,"staff_id"?: string | null,"version"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"category_id"?: string | null,"created_at"?: string,"created_by"?: string,"direction"?: string,"id"?: string,"interest_kobo"?: number | null,"kind"?: string,"loan_id"?: string | null,"method"?: string,"note"?: string | null,"paid_on"?: string,"payee_id"?: string | null,"reference"?: string | null,"request_key"?: string,"salary_month"?: string | null,"staff_id"?: string | null,"version"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "br_entries_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "br_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "br_entries_loan_id_fkey"
      columns: ["loan_id"]
isOneToOne: false
      referencedRelation: "br_loans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "br_entries_payee_id_fkey"
      columns: ["payee_id"]
isOneToOne: false
      referencedRelation: "br_payees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "br_entries_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "br_staff"
      referencedColumns: ["id"]
    }
                  ]
                },"br_entry_versions": {
                  Row: {
                    "action": string,"at": string,"by": string,"entry_id": string,"reason": string | null,"row": NonNullable<Json>,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"at": string,"by": string,"entry_id": string,"reason"?: string | null,"row": NonNullable<Json>,"version": number
                  }
                  Update: {
                    "action"?: string,"at"?: string,"by"?: string,"entry_id"?: string,"reason"?: string | null,"row"?: NonNullable<Json>,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "br_entry_versions_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "br_entries"
      referencedColumns: ["id"]
    }
                  ]
                },"br_files": {
                  Row: {
                    "added_at": string,"added_by": string,"entry_id": string | null,"id": string,"loan_id": string | null,"mime_type": string,"remove_reason": string | null,"removed_at": string | null,"removed_by": string | null,"size_bytes": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at": string,"added_by": string,"entry_id"?: string | null,"id"?: string,"loan_id"?: string | null,"mime_type": string,"remove_reason"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"size_bytes": number,"storage_path": string
                  }
                  Update: {
                    "added_at"?: string,"added_by"?: string,"entry_id"?: string | null,"id"?: string,"loan_id"?: string | null,"mime_type"?: string,"remove_reason"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"size_bytes"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "br_files_entry_id_fkey"
      columns: ["entry_id"]
isOneToOne: false
      referencedRelation: "br_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "br_files_loan_id_fkey"
      columns: ["loan_id"]
isOneToOne: false
      referencedRelation: "br_loans"
      referencedColumns: ["id"]
    }
                  ]
                },"br_loans": {
                  Row: {
                    "amount_kobo": number,"created_at": string,"created_by": string,"id": string,"lender_payee_id": string,"method": string,"received_on": string,"terms_note": string | null,"version": number,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"created_at": string,"created_by": string,"id"?: string,"lender_payee_id": string,"method": string,"received_on": string,"terms_note"?: string | null,"version"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"created_at"?: string,"created_by"?: string,"id"?: string,"lender_payee_id"?: string,"method"?: string,"received_on"?: string,"terms_note"?: string | null,"version"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "br_loans_lender_payee_id_fkey"
      columns: ["lender_payee_id"]
isOneToOne: false
      referencedRelation: "br_payees"
      referencedColumns: ["id"]
    }
                  ]
                },"br_month_events": {
                  Row: {
                    "action": string,"at": string,"by": string,"data": Json | null,"id": number,"month": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"at": string,"by": string,"data"?: Json | null,"id"?: never,"month": string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"at"?: string,"by"?: string,"data"?: Json | null,"id"?: never,"month"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"br_months": {
                  Row: {
                    "locked": boolean,"month": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "locked": boolean,"month": string,"version": number
                  }
                  Update: {
                    "locked"?: boolean,"month"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"br_payees": {
                  Row: {
                    "active": boolean,"id": string,"kind": string,"name": string,"name_key": string,"note": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"kind": string,"name": string,"name_key": string,"note"?: string | null,"version"?: number
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"kind"?: string,"name"?: string,"name_key"?: string,"note"?: string | null,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"br_requests": {
                  Row: {
                    "at": string,"created_by": string,"function": string,"key": string,"record_id": string | null,"request_hash": string,"result": Json | null,"txid": number
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"created_by": string,"function": string,"key": string,"record_id"?: string | null,"request_hash": string,"result"?: Json | null,"txid": number
                  }
                  Update: {
                    "at"?: string,"created_by"?: string,"function"?: string,"key"?: string,"record_id"?: string | null,"request_hash"?: string,"result"?: Json | null,"txid"?: number
                  }
                  Relationships: [
                    
                  ]
                },"br_staff": {
                  Row: {
                    "id": string,"left_on": string | null,"payee_id": string,"role_title": string | null,"started_on": string,"usual_pay_kobo": number,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"left_on"?: string | null,"payee_id": string,"role_title"?: string | null,"started_on": string,"usual_pay_kobo": number,"version"?: number
                  }
                  Update: {
                    "id"?: string,"left_on"?: string | null,"payee_id"?: string,"role_title"?: string | null,"started_on"?: string,"usual_pay_kobo"?: number,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "br_staff_payee_id_fkey"
      columns: ["payee_id"]
isOneToOne: true
      referencedRelation: "br_payees"
      referencedColumns: ["id"]
    }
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"distributor_payouts": {
                  Row: {
                    "account_changed_after_call": boolean,"account_snapshot": NonNullable<Json>,"correct_reason": string | null,"corrects": string | null,"distributor_id": string,"id": string,"idempotency_key": string,"method": string,"paid_on": string,"phone_confirmed": boolean,"phone_number_called": string | null,"recorded_at": string,"recorded_by": string,"reference": string | null,"request_hash": string,"total_kobo": number,"trusted_phone_at_record": string | null,"version": number,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_changed_after_call"?: boolean,"account_snapshot": NonNullable<Json>,"correct_reason"?: string | null,"corrects"?: string | null,"distributor_id": string,"id"?: string,"idempotency_key": string,"method": string,"paid_on": string,"phone_confirmed"?: boolean,"phone_number_called"?: string | null,"recorded_at": string,"recorded_by": string,"reference"?: string | null,"request_hash": string,"total_kobo": number,"trusted_phone_at_record"?: string | null,"version"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "account_changed_after_call"?: boolean,"account_snapshot"?: NonNullable<Json>,"correct_reason"?: string | null,"corrects"?: string | null,"distributor_id"?: string,"id"?: string,"idempotency_key"?: string,"method"?: string,"paid_on"?: string,"phone_confirmed"?: boolean,"phone_number_called"?: string | null,"recorded_at"?: string,"recorded_by"?: string,"reference"?: string | null,"request_hash"?: string,"total_kobo"?: number,"trusted_phone_at_record"?: string | null,"version"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "admin_sm_payout_history"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "distributor_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "my_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "my_voided_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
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
                    "approval_status": string,"business_name": string,"contact_name": string,"created_at": string,"dealer_ref": string,"delivery_address": string,"email": string,"id": string,"location_id": number,"phone": string,"status_message": string | null,"terms_accepted_at": string,"terms_version": string,"trusted_phone": string | null,"trusted_phone_reason": string | null,"trusted_phone_set_at": string | null,"updated_at": string,"user_id": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_status"?: string,"business_name": string,"contact_name": string,"created_at": string,"dealer_ref"?: string,"delivery_address": string,"email": string,"id"?: string,"location_id": number,"phone": string,"status_message"?: string | null,"terms_accepted_at": string,"terms_version": string,"trusted_phone"?: string | null,"trusted_phone_reason"?: string | null,"trusted_phone_set_at"?: string | null,"updated_at": string,"user_id"?: string | null,"version"?: number
                  }
                  Update: {
                    "approval_status"?: string,"business_name"?: string,"contact_name"?: string,"created_at"?: string,"dealer_ref"?: string,"delivery_address"?: string,"email"?: string,"id"?: string,"location_id"?: number,"phone"?: string,"status_message"?: string | null,"terms_accepted_at"?: string,"terms_version"?: string,"trusted_phone"?: string | null,"trusted_phone_reason"?: string | null,"trusted_phone_set_at"?: string | null,"updated_at"?: string,"user_id"?: string | null,"version"?: number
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
                },"help_answer_events": {
                  Row: {
                    "actor_id": string | null,"answer_id": string,"at": string,"changes": Json,"id": number,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"answer_id": string,"at": string,"changes"?: Json,"id"?: number,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"answer_id"?: string,"at"?: string,"changes"?: Json,"id"?: number,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"help_answers": {
                  Row: {
                    "active": boolean,"answer": string,"audience": string,"created_at": string,"created_by": string | null,"id": string,"link": string | null,"other_ways": (string)[],"question": string,"suggested_order": number | null,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"answer": string,"audience": string,"created_at": string,"created_by"?: string | null,"id": string,"link"?: string | null,"other_ways"?: (string)[],"question": string,"suggested_order"?: number | null,"updated_at": string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "active"?: boolean,"answer"?: string,"audience"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"link"?: string | null,"other_ways"?: (string)[],"question"?: string,"suggested_order"?: number | null,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"help_question_events": {
                  Row: {
                    "actor_id": string | null,"at": string,"id": number,"question_id": string,"reply": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"at": string,"id"?: number,"question_id": string,"reply"?: string | null,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"at"?: string,"id"?: number,"question_id"?: string,"reply"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "help_question_events_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "help_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"help_questions": {
                  Row: {
                    "asker_id": string,"asker_kind": string,"created_at": string,"id": string,"replied_at": string | null,"replied_by": string | null,"reply": string | null,"reply_seen_at": string | null,"status": string,"text": string,"text_key": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "asker_id": string,"asker_kind": string,"created_at": string,"id": string,"replied_at"?: string | null,"replied_by"?: string | null,"reply"?: string | null,"reply_seen_at"?: string | null,"status": string,"text": string,"text_key": string,"version"?: number
                  }
                  Update: {
                    "asker_id"?: string,"asker_kind"?: string,"created_at"?: string,"id"?: string,"replied_at"?: string | null,"replied_by"?: string | null,"reply"?: string | null,"reply_seen_at"?: string | null,"status"?: string,"text"?: string,"text_key"?: string,"version"?: number
                  }
                  Relationships: [
                    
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
                    "about": string | null,"audience": string,"claimed_at": string | null,"created_at": string,"distributor_id": string | null,"id": string,"last_error": string | null,"order_id": string | null,"order_version": number | null,"original_at": string | null,"payload": NonNullable<Json>,"payout_id": string | null,"recipient": string,"replaced_by": string | null,"sent_at": string | null,"seq": number,"source_id": string | null,"status": string,"template": string,"can_resend": boolean | null
                  }
                  ComputedFields: "can_resend"
                  Insert: {
                    "about"?: string | null,"audience": string,"claimed_at"?: string | null,"created_at": string,"distributor_id"?: string | null,"id"?: string,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload": NonNullable<Json>,"payout_id"?: string | null,"recipient": string,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: never,"source_id"?: string | null,"status"?: string,"template": string
                  }
                  Update: {
                    "about"?: string | null,"audience"?: string,"claimed_at"?: string | null,"created_at"?: string,"distributor_id"?: string | null,"id"?: string,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload"?: NonNullable<Json>,"payout_id"?: string | null,"recipient"?: string,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: never,"source_id"?: string | null,"status"?: string,"template"?: string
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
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
      foreignKeyName: "notification_jobs_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payout_history"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "distributor_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_jobs_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_voided_payouts"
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
                },"own_prices": {
                  Row: {
                    "distributor_id": string | null,"id": string,"kind": string,"outlet_id": string | null,"price_kobo": number,"sm_account_id": string | null,"updated_at": string,"updated_by": string,"variant_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "distributor_id"?: string | null,"id"?: string,"kind": string,"outlet_id"?: string | null,"price_kobo": number,"sm_account_id"?: string | null,"updated_at": string,"updated_by": string,"variant_id": string,"version"?: number
                  }
                  Update: {
                    "distributor_id"?: string | null,"id"?: string,"kind"?: string,"outlet_id"?: string | null,"price_kobo"?: number,"sm_account_id"?: string | null,"updated_at"?: string,"updated_by"?: string,"variant_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "own_prices_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },
                    {
      foreignKeyName: "own_prices_sm_account_id_fkey"
      columns: ["sm_account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },
                    {
      foreignKeyName: "own_prices_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "sm_branches"
      referencedColumns: ["outlet_id"]
    },
                    {
      foreignKeyName: "own_prices_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"price_changes": {
                  Row: {
                    "at": string,"by_admin": string | null,"distributor_id": string | null,"id": number,"kind": string,"new_kobo": number | null,"old_kobo": number | null,"outlet_id": string | null,"reason": string | null,"scope": string,"sm_account_id": string | null,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"by_admin"?: string | null,"distributor_id"?: string | null,"id"?: number,"kind": string,"new_kobo"?: number | null,"old_kobo"?: number | null,"outlet_id"?: string | null,"reason"?: string | null,"scope": string,"sm_account_id"?: string | null,"variant_id": string
                  }
                  Update: {
                    "at"?: string,"by_admin"?: string | null,"distributor_id"?: string | null,"id"?: number,"kind"?: string,"new_kobo"?: number | null,"old_kobo"?: number | null,"outlet_id"?: string | null,"reason"?: string | null,"scope"?: string,"sm_account_id"?: string | null,"variant_id"?: string
                  }
                  Relationships: [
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"outlet_events": {
                  Row: {
                    "actor_id": string | null,"at": string,"changes": NonNullable<Json>,"confirmed_not_duplicate": boolean,"id": number,"outlet_id": string,"reason": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"at": string,"changes"?: NonNullable<Json>,"confirmed_not_duplicate"?: boolean,"id"?: never,"outlet_id": string,"reason"?: string | null,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"at"?: string,"changes"?: NonNullable<Json>,"confirmed_not_duplicate"?: boolean,"id"?: never,"outlet_id"?: string,"reason"?: string | null,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"outlet_products": {
                  Row: {
                    "outlet_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "outlet_id": string,"product_id": string
                  }
                  Update: {
                    "outlet_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlet_products_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_products_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_products_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_products_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"outlet_town_live": {
                  Row: {
                    "at": string,"town_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"town_id": string
                  }
                  Update: {
                    "at"?: string,"town_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlet_town_live_town_id_fkey"
      columns: ["town_id"]
isOneToOne: true
      referencedRelation: "admin_outlet_towns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_town_live_town_id_fkey"
      columns: ["town_id"]
isOneToOne: true
      referencedRelation: "outlet_towns"
      referencedColumns: ["id"]
    }
                  ]
                },"outlet_towns": {
                  Row: {
                    "active": boolean,"aliases": (string)[],"created_at": string,"id": string,"name": string,"slug": string,"state": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"aliases"?: (string)[],"created_at": string,"id"?: string,"name": string,"slug": string,"state": string,"updated_at": string,"version"?: number
                  }
                  Update: {
                    "active"?: boolean,"aliases"?: (string)[],"created_at"?: string,"id"?: string,"name"?: string,"slug"?: string,"state"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"outlet_types": {
                  Row: {
                    "id": string,"name": string,"retired": boolean,"slug": string,"sort_order": number,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"retired"?: boolean,"slug": string,"sort_order"?: number,"version"?: number
                  }
                  Update: {
                    "id"?: string,"name"?: string,"retired"?: boolean,"slug"?: string,"sort_order"?: number,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"outlets": {
                  Row: {
                    "address": string | null,"area": string | null,"branch_label": string | null,"created_at": string,"description": string | null,"distributor_id": string | null,"email": string | null,"ever_published": boolean,"hidden_reason": string | null,"id": string,"internal_note": string | null,"name": string | null,"phone_e164": string | null,"published_at": string | null,"status": string,"town_id": string | null,"type_id": string | null,"updated_at": string,"version": number,"web_url": string | null,"whatsapp_e164": string | null,"outlet_problems": (string)[] | null
                  }
                  ComputedFields: "outlet_problems"
                  Insert: {
                    "address"?: string | null,"area"?: string | null,"branch_label"?: string | null,"created_at": string,"description"?: string | null,"distributor_id"?: string | null,"email"?: string | null,"ever_published"?: boolean,"hidden_reason"?: string | null,"id": string,"internal_note"?: string | null,"name"?: string | null,"phone_e164"?: string | null,"published_at"?: string | null,"status"?: string,"town_id"?: string | null,"type_id"?: string | null,"updated_at": string,"version"?: number,"web_url"?: string | null,"whatsapp_e164"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"area"?: string | null,"branch_label"?: string | null,"created_at"?: string,"description"?: string | null,"distributor_id"?: string | null,"email"?: string | null,"ever_published"?: boolean,"hidden_reason"?: string | null,"id"?: string,"internal_note"?: string | null,"name"?: string | null,"phone_e164"?: string | null,"published_at"?: string | null,"status"?: string,"town_id"?: string | null,"type_id"?: string | null,"updated_at"?: string,"version"?: number,"web_url"?: string | null,"whatsapp_e164"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_town_id_fkey"
      columns: ["town_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_towns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_town_id_fkey"
      columns: ["town_id"]
isOneToOne: false
      referencedRelation: "outlet_towns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_type_id_fkey"
      columns: ["type_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_type_id_fkey"
      columns: ["type_id"]
isOneToOne: false
      referencedRelation: "outlet_types"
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
                },"payout_account_history": {
                  Row: {
                    "account_name": string,"account_number": string,"bank_name": string,"changed_at": string,"distributor_id": string,"id": number,"session_id": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "account_name": string,"account_number": string,"bank_name": string,"changed_at": string,"distributor_id": string,"id"?: never,"session_id"?: string | null,"version": number
                  }
                  Update: {
                    "account_name"?: string,"account_number"?: string,"bank_name"?: string,"changed_at"?: string,"distributor_id"?: string,"id"?: never,"session_id"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "payout_account_history_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "payout_account_history_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "payout_account_history_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "payout_account_history_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"payout_accounts": {
                  Row: {
                    "account_name": string,"account_number": string,"bank_name": string,"changed_at": string,"distributor_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "account_name": string,"account_number": string,"bank_name": string,"changed_at": string,"distributor_id": string,"version"?: number
                  }
                  Update: {
                    "account_name"?: string,"account_number"?: string,"bank_name"?: string,"changed_at"?: string,"distributor_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "payout_accounts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "payout_accounts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "payout_accounts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "payout_accounts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: true
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"payout_checks": {
                  Row: {
                    "done_at": string,"done_by": string,"id": number,"matched": number,"note": string | null,"period_from": string,"period_to": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at": string,"done_by": string,"id"?: never,"matched": number,"note"?: string | null,"period_from": string,"period_to": string
                  }
                  Update: {
                    "done_at"?: string,"done_by"?: string,"id"?: never,"matched"?: number,"note"?: string | null,"period_from"?: string,"period_to"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payout_lines": {
                  Row: {
                    "amount_kobo": number,"order_id": string,"payout_id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"order_id": string,"payout_id": string,"reason"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"order_id"?: string,"payout_id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payout_history"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "distributor_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_voided_payouts"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "available": boolean,"id": string,"label": string,"min_qty": number | null,"ordering_unit": string | null,"product_id": string,"qty_increment": number | null,"size_amount": number | null,"size_container": string | null,"size_measure": string | null,"units_per_ordering_unit": number | null,"version": number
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
                    "bank_account_name": string | null,"bank_account_number": string | null,"bank_name": string | null,"charis_tin": string | null,"contact_email": string | null,"contact_phone": string | null,"id": number,"lead_time_basis": string,"lead_time_days": number,"notification_recipients": (string)[],"seller_address": string | null,"seller_legal_name": string | null,"seller_rc_number": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_account_name"?: string | null,"bank_account_number"?: string | null,"bank_name"?: string | null,"charis_tin"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"id"?: number,"lead_time_basis"?: string,"lead_time_days"?: number,"notification_recipients"?: (string)[],"seller_address"?: string | null,"seller_legal_name"?: string | null,"seller_rc_number"?: string | null,"version"?: number
                  }
                  Update: {
                    "bank_account_name"?: string | null,"bank_account_number"?: string | null,"bank_name"?: string | null,"charis_tin"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"id"?: number,"lead_time_basis"?: string,"lead_time_days"?: number,"notification_recipients"?: (string)[],"seller_address"?: string | null,"seller_legal_name"?: string | null,"seller_rc_number"?: string | null,"version"?: number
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
                },"sm_accounts": {
                  Row: {
                    "account_ref": string,"billing_address": string,"billing_mode": string,"contact_name": string | null,"created_at": string,"email": string | null,"id": string,"internal_note": string | null,"name": string,"phone_e164": string | null,"state": string,"status": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "account_ref"?: string,"billing_address": string,"billing_mode": string,"contact_name"?: string | null,"created_at": string,"email"?: string | null,"id"?: string,"internal_note"?: string | null,"name": string,"phone_e164"?: string | null,"state": string,"status"?: string,"updated_at": string,"version"?: number
                  }
                  Update: {
                    "account_ref"?: string,"billing_address"?: string,"billing_mode"?: string,"contact_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"internal_note"?: string | null,"name"?: string,"phone_e164"?: string | null,"state"?: string,"status"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"sm_adjustment_settlements": {
                  Row: {
                    "amount_kobo": number,"at": string,"by": string,"id": string,"kind": string,"note": string,"order_id": string,"payout_id": string | null,"undo_reason": string | null,"undone_at": string | null,"undone_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"at": string,"by": string,"id"?: string,"kind"?: string,"note": string,"order_id": string,"payout_id"?: string | null,"undo_reason"?: string | null,"undone_at"?: string | null,"undone_by"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"at"?: string,"by"?: string,"id"?: string,"kind"?: string,"note"?: string,"order_id"?: string,"payout_id"?: string | null,"undo_reason"?: string | null,"undone_at"?: string | null,"undone_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payout_history"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "distributor_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_voided_payouts"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_branches": {
                  Row: {
                    "account_id": string,"created_at": string,"distributor_id": string | null,"linked_since": string | null,"outlet_id": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"created_at": string,"distributor_id"?: string | null,"linked_since"?: string | null,"outlet_id": string,"updated_at": string,"version"?: number
                  }
                  Update: {
                    "account_id"?: string,"created_at"?: string,"distributor_id"?: string | null,"linked_since"?: string | null,"outlet_id"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_branches_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_owed"
      referencedColumns: ["account_id"]
    },{
      foreignKeyName: "sm_branches_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_credit_moves": {
                  Row: {
                    "amount_kobo": number,"at": string,"by": string,"from_order_id": string,"id": string,"reason": string,"to_order_id": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"at": string,"by": string,"from_order_id": string,"id"?: string,"reason": string,"to_order_id": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"at"?: string,"by"?: string,"from_order_id"?: string,"id"?: string,"reason"?: string,"to_order_id"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_credit_moves_from_order_id_fkey"
      columns: ["from_order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_credit_moves_from_order_id_fkey"
      columns: ["from_order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_credit_moves_from_order_id_fkey"
      columns: ["from_order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_credit_moves_from_order_id_fkey"
      columns: ["from_order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_credit_moves_from_order_id_fkey"
      columns: ["from_order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_credit_moves_to_order_id_fkey"
      columns: ["to_order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_credit_moves_to_order_id_fkey"
      columns: ["to_order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_credit_moves_to_order_id_fkey"
      columns: ["to_order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_credit_moves_to_order_id_fkey"
      columns: ["to_order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_credit_moves_to_order_id_fkey"
      columns: ["to_order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_events": {
                  Row: {
                    "account_id": string | null,"actor_id": string | null,"at": string,"data": NonNullable<Json>,"distributor_id": string | null,"id": number,"order_id": string | null,"outlet_id": string | null,"payout_id": string | null,"type": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id"?: string | null,"actor_id"?: string | null,"at": string,"data"?: NonNullable<Json>,"distributor_id"?: string | null,"id"?: never,"order_id"?: string | null,"outlet_id"?: string | null,"payout_id"?: string | null,"type": string,"visibility"?: string
                  }
                  Update: {
                    "account_id"?: string | null,"actor_id"?: string | null,"at"?: string,"data"?: NonNullable<Json>,"distributor_id"?: string | null,"id"?: never,"order_id"?: string | null,"outlet_id"?: string | null,"payout_id"?: string | null,"type"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_events_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_events_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_owed"
      referencedColumns: ["account_id"]
    },{
      foreignKeyName: "sm_events_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_invoices": {
                  Row: {
                    "bank_snapshot": Json | null,"cancelled": boolean,"charis_tin": string | null,"delivered_on_at_issue": string | null,"distributor_reason": string | null,"id": string,"issued_at": string,"issued_by": string | null,"lines": NonNullable<Json>,"lpo_number": string | null,"margin_kobo": number,"order_id": string,"pdf_ready_at": string | null,"pdf_sha256": string | null,"pdf_status": string,"reason": string | null,"received_at_issue_kobo": number,"superseded_at": string | null,"total_kobo": number,"version_no": number,"written_off_at_issue_kobo": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_snapshot"?: Json | null,"cancelled"?: boolean,"charis_tin"?: string | null,"delivered_on_at_issue"?: string | null,"distributor_reason"?: string | null,"id"?: string,"issued_at": string,"issued_by"?: string | null,"lines": NonNullable<Json>,"lpo_number"?: string | null,"margin_kobo": number,"order_id": string,"pdf_ready_at"?: string | null,"pdf_sha256"?: string | null,"pdf_status"?: string,"reason"?: string | null,"received_at_issue_kobo": number,"superseded_at"?: string | null,"total_kobo": number,"version_no": number,"written_off_at_issue_kobo"?: number | null
                  }
                  Update: {
                    "bank_snapshot"?: Json | null,"cancelled"?: boolean,"charis_tin"?: string | null,"delivered_on_at_issue"?: string | null,"distributor_reason"?: string | null,"id"?: string,"issued_at"?: string,"issued_by"?: string | null,"lines"?: NonNullable<Json>,"lpo_number"?: string | null,"margin_kobo"?: number,"order_id"?: string,"pdf_ready_at"?: string | null,"pdf_sha256"?: string | null,"pdf_status"?: string,"reason"?: string | null,"received_at_issue_kobo"?: number,"superseded_at"?: string | null,"total_kobo"?: number,"version_no"?: number,"written_off_at_issue_kobo"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_order_lines": {
                  Row: {
                    "dist_unit_price_kobo": number | null,"id": number,"line_no": number,"order_id": string,"ordering_unit": string,"product_name": string,"qty_delivered": number | null,"qty_ordered": number,"qty_returned": number,"removed": boolean,"sm_unit_price_kobo": number,"units_per_ordering_unit": number,"variant_id": string,"variant_label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dist_unit_price_kobo"?: number | null,"id"?: never,"line_no": number,"order_id": string,"ordering_unit": string,"product_name": string,"qty_delivered"?: number | null,"qty_ordered": number,"qty_returned"?: number,"removed"?: boolean,"sm_unit_price_kobo": number,"units_per_ordering_unit": number,"variant_id": string,"variant_label": string
                  }
                  Update: {
                    "dist_unit_price_kobo"?: number | null,"id"?: never,"line_no"?: number,"order_id"?: string,"ordering_unit"?: string,"product_name"?: string,"qty_delivered"?: number | null,"qty_ordered"?: number,"qty_returned"?: number,"removed"?: boolean,"sm_unit_price_kobo"?: number,"units_per_ordering_unit"?: number,"variant_id"?: string,"variant_label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_order_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_order_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_order_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_order_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_order_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_order_lines_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_orders": {
                  Row: {
                    "account_id": string,"account_snapshot": NonNullable<Json>,"branch_snapshot": NonNullable<Json>,"created_at": string,"delivered_on": string | null,"delivery_charge_kobo": number,"delivery_date": string | null,"distributor_id": string | null,"distributor_part_kobo": number,"entered_by": string,"forfeited_close_event": number | null,"forfeited_closed_at": string | null,"forfeited_unlink_event": number | null,"forfeited_unlinked_at": string | null,"id": string,"idempotency_key": string,"invoice_number": string,"lpo_number": string | null,"order_number": string,"outlet_id": string,"received_by": string | null,"request_hash": string,"seller_snapshot": NonNullable<Json>,"status": string,"updated_at": string,"version": number,"write_off_reason": string | null,"written_off_at": string | null,"written_off_kobo": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"account_snapshot": NonNullable<Json>,"branch_snapshot": NonNullable<Json>,"created_at": string,"delivered_on"?: string | null,"delivery_charge_kobo": number,"delivery_date"?: string | null,"distributor_id"?: string | null,"distributor_part_kobo": number,"entered_by": string,"forfeited_close_event"?: number | null,"forfeited_closed_at"?: string | null,"forfeited_unlink_event"?: number | null,"forfeited_unlinked_at"?: string | null,"id"?: string,"idempotency_key": string,"invoice_number"?: string,"lpo_number"?: string | null,"order_number"?: string,"outlet_id": string,"received_by"?: string | null,"request_hash": string,"seller_snapshot": NonNullable<Json>,"status"?: string,"updated_at": string,"version"?: number,"write_off_reason"?: string | null,"written_off_at"?: string | null,"written_off_kobo"?: number | null
                  }
                  Update: {
                    "account_id"?: string,"account_snapshot"?: NonNullable<Json>,"branch_snapshot"?: NonNullable<Json>,"created_at"?: string,"delivered_on"?: string | null,"delivery_charge_kobo"?: number,"delivery_date"?: string | null,"distributor_id"?: string | null,"distributor_part_kobo"?: number,"entered_by"?: string,"forfeited_close_event"?: number | null,"forfeited_closed_at"?: string | null,"forfeited_unlink_event"?: number | null,"forfeited_unlinked_at"?: string | null,"id"?: string,"idempotency_key"?: string,"invoice_number"?: string,"lpo_number"?: string | null,"order_number"?: string,"outlet_id"?: string,"received_by"?: string | null,"request_hash"?: string,"seller_snapshot"?: NonNullable<Json>,"status"?: string,"updated_at"?: string,"version"?: number,"write_off_reason"?: string | null,"written_off_at"?: string | null,"written_off_kobo"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_orders_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_owed"
      referencedColumns: ["account_id"]
    },{
      foreignKeyName: "sm_orders_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_payments": {
                  Row: {
                    "amount_kobo": number,"at": string,"bank_amount_kobo": number | null,"bank_checked": boolean,"bank_txn_ref": string | null,"by": string,"cheque_bank": string | null,"cheque_number": string | null,"corrects": string | null,"id": string,"manual_payer": string | null,"manual_reason": string | null,"manual_statement_line": string | null,"method": string,"note": string | null,"order_id": string,"received_on": string,"ref_key": string | null,"shared_reason": string | null,"shared_with": (string)[],"similar_reason": string | null,"similar_to": (string)[],"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"at": string,"bank_amount_kobo"?: number | null,"bank_checked"?: boolean,"bank_txn_ref"?: string | null,"by": string,"cheque_bank"?: string | null,"cheque_number"?: string | null,"corrects"?: string | null,"id"?: string,"manual_payer"?: string | null,"manual_reason"?: string | null,"manual_statement_line"?: string | null,"method": string,"note"?: string | null,"order_id": string,"received_on": string,"ref_key"?: string | null,"shared_reason"?: string | null,"shared_with"?: (string)[],"similar_reason"?: string | null,"similar_to"?: (string)[],"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"at"?: string,"bank_amount_kobo"?: number | null,"bank_checked"?: boolean,"bank_txn_ref"?: string | null,"by"?: string,"cheque_bank"?: string | null,"cheque_number"?: string | null,"corrects"?: string | null,"id"?: string,"manual_payer"?: string | null,"manual_reason"?: string | null,"manual_statement_line"?: string | null,"method"?: string,"note"?: string | null,"order_id"?: string,"received_on"?: string,"ref_key"?: string | null,"shared_reason"?: string | null,"shared_with"?: (string)[],"similar_reason"?: string | null,"similar_to"?: (string)[],"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_payments_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "sm_payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_refunds": {
                  Row: {
                    "amount_kobo": number,"at": string,"by": string,"id": string,"note": string | null,"order_id": string,"reason": string | null,"refunded_on": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"at": string,"by": string,"id"?: string,"note"?: string | null,"order_id": string,"reason"?: string | null,"refunded_on": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"at"?: string,"by"?: string,"id"?: string,"note"?: string | null,"order_id"?: string,"reason"?: string | null,"refunded_on"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_refunds_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"sm_returns": {
                  Row: {
                    "at": string,"by": string,"distributor_reason": string | null,"id": string,"line_no": number,"order_id": string,"qty": number,"reason": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"by": string,"distributor_reason"?: string | null,"id"?: string,"line_no": number,"order_id": string,"qty": number,"reason": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "at"?: string,"by"?: string,"distributor_reason"?: string | null,"id"?: string,"line_no"?: number,"order_id"?: string,"qty"?: number,"reason"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sm_returns_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_returns_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_returns_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_returns_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_returns_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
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
                },"variant_mm_prices": {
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
      foreignKeyName: "variant_mm_prices_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: true
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"variant_sm_prices": {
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
      foreignKeyName: "variant_sm_prices_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: true
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"unanswered_questions": {
                  Row: {
                    "first_at": string,"last_at": string,"text": string,"text_key": string,"times": number
                  }
                  ComputedFields: never
                  Insert: {
                    "first_at": string,"last_at": string,"text": string,"text_key": string,"times"?: number
                  }
                  Update: {
                    "first_at"?: string,"last_at"?: string,"text"?: string,"text_key"?: string,"times"?: number
                  }
                  Relationships: [
                    
                  ]
                },"website_answer_events": {
                  Row: {
                    "actor_id": string | null,"answer_id": string,"at": string,"changes": Json,"id": number,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"answer_id": string,"at": string,"changes"?: Json,"id"?: number,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"answer_id"?: string,"at"?: string,"changes"?: Json,"id"?: number,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"website_answers": {
                  Row: {
                    "active": boolean,"answer": string,"buttons": (string)[],"created_at": string,"created_by": string | null,"id": string,"other_ways": (string)[],"question": string,"show_products": boolean,"suggested_order": number | null,"topic": string,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"answer": string,"buttons"?: (string)[],"created_at": string,"created_by"?: string | null,"id": string,"other_ways"?: (string)[],"question": string,"show_products"?: boolean,"suggested_order"?: number | null,"topic": string,"updated_at": string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "active"?: boolean,"answer"?: string,"buttons"?: (string)[],"created_at"?: string,"created_by"?: string | null,"id"?: string,"other_ways"?: (string)[],"question"?: string,"show_products"?: boolean,"suggested_order"?: number | null,"topic"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "admin_price_history": {
                  Row: {
                    "at": string,"by_name": string,"distributor_id": string | null,"id": number,"kind": string,"new_kobo": number | null,"old_kobo": number | null,"outlet_id": string | null,"product_id": string | null,"product_name": string,"reason": string | null,"scope": string,"size_label": string,"sm_account_id": string | null,"variant_id": string,"whose": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_blog_post_events": {
                  Row: {
                    "actor_id": string | null,"actor_name": string | null,"at": string,"changes": NonNullable<Json>,"id": number,"post_id": string,"type": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_blog_posts": {
                  Row: {
                    "author_id": string | null,"author_name": string | null,"author_on_staff": boolean | null,"body": string,"cover_alt": string | null,"cover_path": string | null,"created_at": string,"created_by": string | null,"ever_published": boolean,"id": string,"last_changed_at": string | null,"last_changed_by": string | null,"last_published_at": string | null,"published_at": string | null,"slug": string,"status": string,"status_line": string | null,"summary": string | null,"title": string,"topic": string | null,"unpublished_at": string | null,"unpublished_by": string | null,"unpublished_by_name": string | null,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "blog_posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "blog_authors"
      referencedColumns: ["user_id"]
    }
                  ]
                },"admin_distributor_matches": {
                  Row: {
                    "approval_status": string,"business_name": string,"dealer_ref": string,"distributor_id": string,"other_id": string,"same_address": boolean | null,"same_name": boolean | null,"same_phone": boolean | null,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_help_answer_events": {
                  Row: {
                    "actor_id": string | null,"actor_name": string | null,"answer_id": string | null,"at": string | null,"changes": Json | null,"id": number | null,"type": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_help_answers": {
                  Row: {
                    "active": boolean | null,"answer": string | null,"audience": string | null,"created_at": string | null,"id": string | null,"last_changed_at": string | null,"last_changed_by": string | null,"link": string | null,"other_ways": (string)[] | null,"question": string | null,"suggested_order": number | null,"updated_at": string | null,"version": number | null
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_outlet_events": {
                  Row: {
                    "actor_id": string | null,"actor_name": string | null,"at": string,"changes": NonNullable<Json>,"confirmed_not_duplicate": boolean,"id": number,"outlet_id": string,"reason": string | null,"type": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_outlet_list": {
                  Row: {
                    "address": string | null,"area": string | null,"branch_label": string | null,"created_at": string,"dealer_ref": string | null,"description": string | null,"distributor_id": string | null,"distributor_name": string | null,"email": string | null,"ever_published": boolean,"hidden_reason": string | null,"id": string,"internal_note": string | null,"last_changed_at": string | null,"last_changed_by": string | null,"linked_account_closed": boolean | null,"name": string | null,"phone_e164": string | null,"problems": (string)[] | null,"product_ids": (string)[] | null,"published_at": string | null,"state": string | null,"state_slug": string | null,"status": string,"town_active": boolean | null,"town_id": string | null,"town_name": string | null,"town_slug": string | null,"type_id": string | null,"type_name": string | null,"type_retired": boolean | null,"updated_at": string,"version": number,"web_url": string | null,"whatsapp_e164": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "outlets_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_town_id_fkey"
      columns: ["town_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_towns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_town_id_fkey"
      columns: ["town_id"]
isOneToOne: false
      referencedRelation: "outlet_towns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_type_id_fkey"
      columns: ["type_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlets_type_id_fkey"
      columns: ["type_id"]
isOneToOne: false
      referencedRelation: "outlet_types"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_outlet_towns": {
                  Row: {
                    "active": boolean,"aliases": (string)[],"id": string,"name": string,"not_published": number | null,"published": number | null,"slug": string,"state": string,"version": number,"went_live": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                           "active"?: boolean | null,"aliases"?: (string)[] | null,"id"?: string | null,"name"?: string | null,"not_published"?: never,"published"?: never,"slug"?: string | null,"state"?: string | null,"version"?: number | null,"went_live"?: never
                         }
                        Update: {
                           "active"?: boolean | null,"aliases"?: (string)[] | null,"id"?: string | null,"name"?: string | null,"not_published"?: never,"published"?: never,"slug"?: string | null,"state"?: string | null,"version"?: number | null,"went_live"?: never
                         }
                        Relationships: [
                    
                  ]
                },"admin_outlet_types": {
                  Row: {
                    "id": string,"name": string,"published": number | null,"retired": boolean,"slug": string,"sort_order": number,"used": number | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                           "id"?: string | null,"name"?: string | null,"published"?: never,"retired"?: boolean | null,"slug"?: string | null,"sort_order"?: number | null,"used"?: never,"version"?: number | null
                         }
                        Update: {
                           "id"?: string | null,"name"?: string | null,"published"?: never,"retired"?: boolean | null,"slug"?: string | null,"sort_order"?: number | null,"used"?: never,"version"?: number | null
                         }
                        Relationships: [
                    
                  ]
                },"admin_queue_counts": {
                  Row: {
                    "count": number | null,"oldest": string | null,"queue": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_accounts": {
                  Row: {
                    "account_ref": string,"balance_kobo": number | null,"billing_address": string,"billing_mode": string,"branch_count": number | null,"contact_name": string | null,"created_at": string,"credit_kobo": number | null,"email": string | null,"id": string,"internal_note": string | null,"last_order_at": string | null,"name": string,"open_orders": number | null,"owed_kobo": number | null,"phone_e164": string | null,"state": string,"status": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                           "account_ref"?: string | null,"balance_kobo"?: never,"billing_address"?: string | null,"billing_mode"?: string | null,"branch_count"?: never,"contact_name"?: string | null,"created_at"?: string | null,"credit_kobo"?: never,"email"?: string | null,"id"?: string | null,"internal_note"?: string | null,"last_order_at"?: never,"name"?: string | null,"open_orders"?: never,"owed_kobo"?: never,"phone_e164"?: string | null,"state"?: string | null,"status"?: string | null,"updated_at"?: string | null,"version"?: number | null
                         }
                        Update: {
                           "account_ref"?: string | null,"balance_kobo"?: never,"billing_address"?: string | null,"billing_mode"?: string | null,"branch_count"?: never,"contact_name"?: string | null,"created_at"?: string | null,"credit_kobo"?: never,"email"?: string | null,"id"?: string | null,"internal_note"?: string | null,"last_order_at"?: never,"name"?: string | null,"open_orders"?: never,"owed_kobo"?: never,"phone_e164"?: string | null,"state"?: string | null,"status"?: string | null,"updated_at"?: string | null,"version"?: number | null
                         }
                        Relationships: [
                    
                  ]
                },"admin_sm_branches": {
                  Row: {
                    "account_id": string,"address": string | null,"branch_label": string | null,"distributor_id": string | null,"distributor_name": string | null,"distributor_status": string | null,"incomplete": boolean | null,"linked_since": string | null,"name": string | null,"open_orders": number | null,"order_count": number | null,"outlet_id": string,"outlet_status": string,"owed_kobo": number | null,"phone_e164": string | null,"state": string | null,"town": string | null,"unpaid_shares": number | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_branches_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_owed"
      referencedColumns: ["account_id"]
    },{
      foreignKeyName: "sm_branches_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_branches_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_sm_closes": {
                  Row: {
                    "at": string,"distributor_id": string | null,"event_id": number,"forfeited_count": number | null,"forfeited_kobo": number | null,"orders_meanwhile": number | null,"reopened_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "at"?: string | null,"distributor_id"?: string | null,"event_id"?: number | null,"forfeited_count"?: never,"forfeited_kobo"?: never,"orders_meanwhile"?: never,"reopened_at"?: never
                         }
                        Update: {
                           "at"?: string | null,"distributor_id"?: string | null,"event_id"?: number | null,"forfeited_count"?: never,"forfeited_kobo"?: never,"orders_meanwhile"?: never,"reopened_at"?: never
                         }
                        Relationships: [
                    {
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_sm_late_pdfs": {
                  Row: {
                    "invoice_id": string,"issued_at": string,"order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "invoice_id"?: string | null,"issued_at"?: string | null,"order_id"?: string | null
                         }
                        Update: {
                           "invoice_id"?: string | null,"issued_at"?: string | null,"order_id"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_invoices_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_sm_orders": {
                  Row: {
                    "account_id": string,"account_name": string,"account_ref": string,"account_state": string,"balance_kobo": number | null,"bank_ok": boolean | null,"branch_address": string | null,"branch_label": string | null,"branch_name": string | null,"branch_phone": string | null,"branch_town": string | null,"complete": boolean | null,"created_at": string,"days_since_delivery": number | null,"dealer_ref": string | null,"delivered_on": string | null,"delivery_charge_kobo": number,"delivery_date": string | null,"distributor_id": string | null,"distributor_name": string | null,"distributor_part_kobo": number,"distributor_reason": string | null,"distributor_status": string | null,"entered_by": string,"entered_by_name": string | null,"forfeit_cause": string | null,"forfeited_closed_at": string | null,"forfeited_unlinked_at": string | null,"id": string,"invoice_number": string,"invoice_total_kobo": number | null,"late": boolean | null,"lpo_number": string | null,"margin_kobo": number | null,"money_recorded": boolean | null,"needs_new_version": boolean | null,"order_number": string,"outlet_id": string,"paid_out_kobo": number | null,"payment_status": string | null,"pdf_pending": boolean | null,"receipt_ok": boolean | null,"received_by": string | null,"received_kobo": number | null,"settled_kobo": number | null,"share_kobo": number | null,"share_owed_kobo": number | null,"share_status": string | null,"status": string,"updated_at": string,"version": number,"write_off_reason": string | null,"written_off_at": string | null,"written_off_kobo": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_orders_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_owed"
      referencedColumns: ["account_id"]
    },{
      foreignKeyName: "sm_orders_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_orders_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_sm_outlet_choices": {
                  Row: {
                    "address": string | null,"branch_label": string | null,"id": string,"name": string | null,"phone_e164": string | null,"town_name": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_owed": {
                  Row: {
                    "account_id": string,"account_ref": string,"days_since": number | null,"distributor_ids": (string)[] | null,"name": string,"oldest_delivered_on": string | null,"owed_kobo": number | null,"phone_e164": string | null,"state": string,"unpaid_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_payout_history": {
                  Row: {
                    "account_changed_after_call": boolean,"account_snapshot": NonNullable<Json>,"correct_reason": string | null,"corrects": string | null,"distributor_id": string,"has_settlement": boolean | null,"id": string,"idempotency_key": string,"kept_money": boolean | null,"kept_part_undone": boolean | null,"lines": Json | null,"method": string,"paid_on": string,"phone_confirmed": boolean,"phone_number_called": string | null,"recorded_at": string,"recorded_by": string,"reference": string | null,"request_hash": string,"total_kobo": number,"trusted_phone_at_record": string | null,"version": number,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "account_changed_after_call"?: boolean | null,"account_snapshot"?: Json | null,"correct_reason"?: string | null,"corrects"?: string | null,"distributor_id"?: string | null,"has_settlement"?: never,"id"?: string | null,"idempotency_key"?: string | null,"kept_money"?: never,"kept_part_undone"?: never,"lines"?: never,"method"?: string | null,"paid_on"?: string | null,"phone_confirmed"?: boolean | null,"phone_number_called"?: string | null,"recorded_at"?: string | null,"recorded_by"?: string | null,"reference"?: string | null,"request_hash"?: string | null,"total_kobo"?: number | null,"trusted_phone_at_record"?: string | null,"version"?: number | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                         }
                        Update: {
                           "account_changed_after_call"?: boolean | null,"account_snapshot"?: Json | null,"correct_reason"?: string | null,"corrects"?: string | null,"distributor_id"?: string | null,"has_settlement"?: never,"id"?: string | null,"idempotency_key"?: string | null,"kept_money"?: never,"kept_part_undone"?: never,"lines"?: never,"method"?: string | null,"paid_on"?: string | null,"phone_confirmed"?: boolean | null,"phone_number_called"?: string | null,"recorded_at"?: string | null,"recorded_by"?: string | null,"reference"?: string | null,"request_hash"?: string | null,"total_kobo"?: number | null,"trusted_phone_at_record"?: string | null,"version"?: number | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "admin_sm_payout_history"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "distributor_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "my_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_corrects_fkey"
      columns: ["corrects"]
isOneToOne: false
      referencedRelation: "my_voided_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "distributor_payouts_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_sm_payouts": {
                  Row: {
                    "account_changed_at": string | null,"adjustments_kobo": number | null,"approval_status": string,"business_name": string,"dealer_ref": string,"distributor_id": string,"distributor_version": number,"due_count": number | null,"due_kobo": number | null,"last_paid_on": string | null,"last_recorded_at": string | null,"last_total_kobo": number | null,"payable_kobo": number | null,"pending_kobo": number | null,"phone": string,"phone_changed_at": string | null,"trusted_phone": string | null,"trusted_phone_set_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_queue_counts": {
                  Row: {
                    "n": number | null,"oldest": string | null,"queue": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_restore_candidates": {
                  Row: {
                    "close_event_id": number,"distributor_id": string | null,"order_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_sm_stale_copies": {
                  Row: {
                    "cause": string | null,"in_queue": boolean | null,"invoice_id": string,"issued_at": string,"order_id": string,"received_at_issue_kobo": number,"received_kobo": number | null,"version_no": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_totals": {
                  Row: {
                    "owed_by_supermarkets_kobo": number | null,"owed_to_distributors_kobo": number | null,"to_deliver_this_week": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_sm_unlinks": {
                  Row: {
                    "account_id": string | null,"at": string,"distributor_id": string | null,"distributor_name": string,"event_id": number,"forfeited_count": number | null,"forfeited_kobo": number | null,"outlet_id": string | null,"reason": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_events_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_events_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "admin_sm_owed"
      referencedColumns: ["account_id"]
    },{
      foreignKeyName: "sm_events_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "sm_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_distributor_matches"
      referencedColumns: ["other_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
    },{
      foreignKeyName: "sm_events_distributor_id_fkey"
      columns: ["distributor_id"]
isOneToOne: false
      referencedRelation: "distributors"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_unsent_jobs": {
                  Row: {
                    "audience": string,"claimed_at": string | null,"created_at": string,"distributor_id": string | null,"id": string,"last_error": string | null,"order_id": string | null,"order_version": number | null,"original_at": string | null,"payload": NonNullable<Json>,"recipient": string,"replaced_by": string | null,"sent_at": string | null,"seq": number,"source_id": string | null,"status": string,"template": string
                  }
                  ComputedFields: never
                  Insert: {
                           "audience"?: string | null,"claimed_at"?: string | null,"created_at"?: string | null,"distributor_id"?: string | null,"id"?: string | null,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload"?: Json | null,"recipient"?: string | null,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: number | null,"source_id"?: string | null,"status"?: string | null,"template"?: string | null
                         }
                        Update: {
                           "audience"?: string | null,"claimed_at"?: string | null,"created_at"?: string | null,"distributor_id"?: string | null,"id"?: string | null,"last_error"?: string | null,"order_id"?: string | null,"order_version"?: number | null,"original_at"?: string | null,"payload"?: Json | null,"recipient"?: string | null,"replaced_by"?: string | null,"sent_at"?: string | null,"seq"?: number | null,"source_id"?: string | null,"status"?: string | null,"template"?: string | null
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
      referencedRelation: "admin_sm_payouts"
      referencedColumns: ["distributor_id"]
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
                },"my_payout_account": {
                  Row: {
                    "account_name": string,"account_number": string,"bank_name": string,"changed_at": string,"phone_unconfirmed": boolean | null,"version": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"my_payout_lines": {
                  Row: {
                    "amount_kobo": number,"branch_name": string | null,"invoice_number": string,"order_id": string,"payout_id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "payout_lines_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "admin_sm_payout_history"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "distributor_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payout_lines_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "my_voided_payouts"
      referencedColumns: ["id"]
    }
                  ]
                },"my_payouts": {
                  Row: {
                    "account_last4": string | null,"bank_name": string | null,"id": string,"method": string,"paid_on": string,"recorded_at": string,"reference": string | null,"total_kobo": number
                  }
                  ComputedFields: never
                  Insert: {
                           "account_last4"?: never,"bank_name"?: never,"id"?: string | null,"method"?: string | null,"paid_on"?: string | null,"recorded_at"?: string | null,"reference"?: string | null,"total_kobo"?: number | null
                         }
                        Update: {
                           "account_last4"?: never,"bank_name"?: never,"id"?: string | null,"method"?: string | null,"paid_on"?: string | null,"recorded_at"?: string | null,"reference"?: string | null,"total_kobo"?: number | null
                         }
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
                },"my_settlements": {
                  Row: {
                    "amount_kobo": number | null,"branch_name": string | null,"id": string,"invoice_number": string,"order_id": string,"payout_paid_on": string | null,"settled_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_restore_candidates"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "admin_sm_stale_copies"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "my_sm_shares"
      referencedColumns: ["order_id"]
    },{
      foreignKeyName: "sm_adjustment_settlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "sm_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"my_sm_branches": {
                  Row: {
                    "account_name": string,"branch_label": string | null,"branch_name": string | null,"order_count": number | null,"outlet_id": string,"state": string | null,"town": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_branches_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: true
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"my_sm_shares": {
                  Row: {
                    "account_name": string,"branch_label": string | null,"branch_name": string | null,"delivered_on": string | null,"delivery_date": string | null,"delivery_part_kobo": number | null,"delivery_status": string,"distributor_reason": string | null,"forfeit_cause": string | null,"invoice_number": string,"invoice_total_kobo": number | null,"margin_kobo": number | null,"order_id": string,"outlet_id": string,"owed_kobo": number | null,"paid_on": string | null,"paid_out_kobo": number | null,"part_limited": boolean | null,"payment_status": string | null,"settled_kobo": number | null,"settled_outside_kobo": number | null,"share_kobo": number | null,"share_status": string | null,"state": string | null,"town": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_outlet_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "admin_sm_outlet_choices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sm_orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"my_voided_payouts": {
                  Row: {
                    "account_last4": string | null,"bank_name": string | null,"id": string,"method": string,"paid_on": string,"part_settled": boolean | null,"reference": string | null,"settled_kobo": number | null,"total_kobo": number,"void_reason": string | null,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                           "account_last4"?: never,"bank_name"?: never,"id"?: string | null,"method"?: string | null,"paid_on"?: string | null,"part_settled"?: never,"reference"?: string | null,"settled_kobo"?: never,"total_kobo"?: number | null,"void_reason"?: string | null,"voided_at"?: string | null
                         }
                        Update: {
                           "account_last4"?: never,"bank_name"?: never,"id"?: string | null,"method"?: string | null,"paid_on"?: string | null,"part_settled"?: never,"reference"?: string | null,"settled_kobo"?: never,"total_kobo"?: number | null,"void_reason"?: string | null,"voided_at"?: string | null
                         }
                        Relationships: [
                    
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
                },"admin_website_answer_events": {
                  Row: {
                    "actor_id": string | null,"actor_name": string | null,"answer_id": string | null,"at": string | null,"changes": Json | null,"id": number | null,"type": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"admin_website_answers": {
                  Row: {
                    "active": boolean | null,"answer": string | null,"buttons": (string)[] | null,"created_at": string | null,"id": string | null,"last_changed_at": string | null,"last_changed_by": string | null,"other_ways": (string)[] | null,"question": string | null,"show_products": boolean | null,"suggested_order": number | null,"topic": string | null,"updated_at": string | null,"version": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "admin_blog_author_choices":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"blog_author":
{ Args: { "before_at"?: string,"before_id"?: string,"slug": string }; Returns: Json
                           },
"blog_post":
{ Args: { "slug": string }; Returns: Json
                           },
"blog_post_slugs":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"blog_posts":
{ Args: { "before_at"?: string,"before_id"?: string,"topic"?: string }; Returns: Json
                           },
"delete_blog_draft":
{ Args: { "expected_version": number,"id": string }; Returns: Json
                           },
"my_blog_author":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"publish_blog_post":
{ Args: { "expected_version": number,"id": string }; Returns: Json
                           },
"save_blog_author":
{ Args: { "expected_version": number | null,"fields": Json }; Returns: Json
                           },
"save_blog_post":
{ Args: { "expected_version": number | null,"fields": Json,"id": string }; Returns: Json
                           },
"unpublish_blog_post":
{ Args: { "expected_version": number,"id": string }; Returns: Json
                           },
"add_sm_branch":
{ Args: { "account_id": string,"confirm_duplicate": boolean,"distributor_id": string,"expected_version": number,"outlet_id": string }; Returns: Json
                           },
"add_staff_note":
{ Args: { "note": string,"note_id": string,"order_id": string }; Returns: boolean
                           },
"admin_account_allowed":
{ Args: { "id": string }; Returns: boolean
                           },
"admin_br_by_category":
{ Args: { "from_day": string,"to_day": string }; Returns: Json
                           },
"admin_br_entries":
{ Args: { "figure"?: string,"filters"?: Json,"page"?: number }; Returns: Json
                           },
"admin_br_entry":
{ Args: { "id": string }; Returns: Json
                           },
"admin_br_history":
{ Args: { "id": string,"table_name": string }; Returns: Json
                           },
"admin_br_loan":
{ Args: { "id": string }; Returns: Json
                           },
"admin_br_loans":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_br_machinery":
{ Args: { "year": number }; Returns: Json
                           },
"admin_br_month":
{ Args: { "month": string }; Returns: Json
                           },
"admin_br_months":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_br_payout_lines":
{ Args: { "month": string }; Returns: Json
                           },
"admin_br_salary_sheet":
{ Args: { "salary_month": string }; Returns: Json
                           },
"admin_br_sales_lines":
{ Args: { "kind": string,"month": string }; Returns: Json
                           },
"admin_br_settings":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_br_staff":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_br_year":
{ Args: { "year": number }; Returns: Json
                           },
"admin_outlets_linked_to":
{ Args: { "distributor_id": string }; Returns: Json
                           },
"admin_sm_forfeit_preview":
{ Args: { "distributor_id": string }; Returns: Json
                           },
"admin_sm_statement":
{ Args: { "account": string,"date_from"?: string,"date_to"?: string }; Returns: Json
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
"br_add_files":
{ Args: { "entry_id": string,"expected_version": number,"loan_id": string,"paths": (string)[],"request_key": string }; Returns: Json
                           },
"br_edit_entry":
{ Args: { "amount_kobo": number,"category_id"?: string,"entry_id": string,"expected_version": number,"interest_kobo"?: number,"method"?: string,"new_payee_name"?: string,"note"?: string,"paid_on": string,"payee_id"?: string,"reason"?: string,"reference"?: string,"request_key": string }; Returns: Json
                           },
"br_edit_loan":
{ Args: { "amount_kobo": number,"expected_version": number,"lender_payee_id": string,"loan_id": string,"method": string,"new_lender_name": string,"reason": string,"received_on": string,"request_key": string,"terms_note": string }; Returns: Json
                           },
"br_lock_month":
{ Args: { "expected_version": number,"month": string,"request_key": string }; Returns: Json
                           },
"br_record_entry":
{ Args: { "amount_kobo": number,"category_id"?: string,"confirm_duplicate"?: boolean,"file_paths"?: (string)[],"interest_kobo"?: number,"kind": string,"loan_id"?: string,"method"?: string,"new_payee_name"?: string,"note"?: string,"paid_on": string,"payee_id"?: string,"reference"?: string,"request_key": string }; Returns: Json
                           },
"br_record_loan":
{ Args: { "amount_kobo": number,"file_paths"?: (string)[],"lender_payee_id": string,"method": string,"new_lender_name": string,"received_on": string,"request_key": string,"terms_note"?: string }; Returns: Json
                           },
"br_record_salaries":
{ Args: { "lines": Json,"method": string,"paid_on": string,"request_key": string,"salary_month": string }; Returns: Json
                           },
"br_remove_file":
{ Args: { "expected_version": number,"file_id": string,"reason": string,"request_key": string }; Returns: Json
                           },
"br_reopen_month":
{ Args: { "expected_version": number,"month": string,"reason": string,"request_key": string }; Returns: Json
                           },
"br_save_category":
{ Args: { "active": boolean,"category_id": string,"expected_version": number,"group_id": string,"name": string,"request_key": string }; Returns: Json
                           },
"br_save_payee":
{ Args: { "active": boolean,"expected_version": number,"kind": string,"name": string,"note": string,"payee_id": string,"request_key": string }; Returns: Json
                           },
"br_save_staff":
{ Args: { "expected_version": number,"left_on": string,"name": string,"reason"?: string,"request_key": string,"role_title": string,"staff_id": string,"started_on": string,"usual_pay_kobo": number }; Returns: Json
                           },
"br_void_entry":
{ Args: { "entry_id": string,"expected_version": number,"reason": string,"request_key": string }; Returns: Json
                           },
"br_void_loan":
{ Args: { "expected_version": number,"loan_id": string,"reason": string,"request_key": string }; Returns: Json
                           },
"can_make_invoice_pdf":
{ Args: { "id": string }; Returns: boolean
                           },
"can_make_sm_invoice_pdf":
{ Args: { "id": string }; Returns: boolean
                           },
"can_read_invoice":
{ Args: { "id": string }; Returns: boolean
                           },
"can_read_receipt":
{ Args: { "file_id": string }; Returns: boolean
                           },
"can_read_record_file":
{ Args: { "file_id": string }; Returns: boolean
                           },
"can_read_sm_invoice":
{ Args: { "id": string }; Returns: boolean
                           },
"can_read_sm_receipt":
{ Args: { "id": string }; Returns: boolean
                           },
"can_resend":
{ Args: { "j": Omit<Database["public"]['Tables']["notification_jobs"]['Row'], Database["public"]['Tables']["notification_jobs"]['ComputedFields']> }; Returns: boolean
                           },
"cancel_order":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"cancel_sm_order":
{ Args: { "expected_version": number,"id": string,"money_sent_back": boolean,"reason": string,"refund_note": string,"refund_on": string }; Returns: Json
                           },
"cart_is_mine":
{ Args: { "cart": string }; Returns: boolean
                           },
"cart_item_allowed":
{ Args: { "cart": string,"variant": string }; Returns: boolean
                           },
"change_sm_order":
{ Args: { "expected_version": number,"id": string,"lines": Json,"reason": string }; Returns: Json
                           },
"claim_notification_job":
{ Args: { "job_id": string }; Returns: Json
                           },
"close_distributor":
{ Args: { "customer_message": string,"expected_version": number,"hide_linked_outlets"?: boolean,"id": string,"internal_note": string,"shown_forfeit_kobo"?: number,"shown_outlet_ids"?: (string)[] }; Returns: Json
                           },
"close_sm_account":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
                           },
"complete_order":
{ Args: { "delivered_on": string,"expected_version": number,"internal_note": string,"order_id": string,"received_by": string }; Returns: Json
                           },
"correct_payment":
{ Args: { "bank_checked": boolean,"credit_id": string,"customer_message": string,"details": Json,"expected_version": number,"manual_reason": string,"reason": string,"shared_reason": string,"shared_with": (string)[],"similar_reason": string,"similar_to": (string)[] }; Returns: Json
                           },
"correct_payout":
{ Args: { "expected_version": number,"id": string,"lines": Json,"method": string,"paid_on": string,"reason": string,"reference": string }; Returns: Json
                           },
"correct_sm_payment":
{ Args: { "amount": number,"bank_amount": number,"bank_checked": boolean,"cheque_bank": string,"cheque_number": string,"expected_version": number,"manual_payer": string,"manual_reason": string,"manual_statement_line": string,"method": string,"payment_id": string,"reason": string,"received_on": string,"ref": string,"shared_reason": string,"shared_with": (string)[],"similar_reason": string,"similar_to": (string)[] }; Returns: Json
                           },
"create_location":
{ Args: { "city_lga": string,"state": string }; Returns: Json
                           },
"create_product":
{ Args: { "fields": Json }; Returns: Json
                           },
"create_sm_order":
{ Args: { "account_id": string,"delivery_charge": number,"distributor_part": number,"idem_key": string,"lines": Json,"lpo_number"?: string,"outlet_id": string,"shown_branch_version": number,"shown_distributor": string,"shown_prices": Json }; Returns: Json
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
"delete_draft_outlet":
{ Args: { "expected_version": number,"id": string }; Returns: Json
                           },
"finish_invoice_pdf":
{ Args: { "id": string,"sha256": string }; Returns: boolean
                           },
"finish_notification_job":
{ Args: { "error": string,"job_id": string,"outcome": string }; Returns: boolean
                           },
"finish_sm_invoice_pdf":
{ Args: { "id": string,"sha256": string }; Returns: boolean
                           },
"finish_sm_invoice_remake":
{ Args: { "id": string,"sha256": string }; Returns: boolean
                           },
"flag_payment":
{ Args: { "customer_message": string,"expected_version": number,"internal_note": string,"order_id": string,"reason_category": string }; Returns: Json
                           },
"go_ahead_short":
{ Args: { "customer_message": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"hide_outlet":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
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
"issue_sm_invoice_copy":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
                           },
"mark_notification_read":
{ Args: { "id": number }; Returns: boolean
                           },
"mark_sm_delivered":
{ Args: { "delivered_on": string,"distributor_reason": string,"expected_version": number,"id": string,"quantities": Json,"reason": string,"received_by": string }; Returns: Json
                           },
"move_outlet_type":
{ Args: { "expected_version": number,"id": string,"other_id": string,"other_version": number }; Returns: Json
                           },
"move_sm_credit":
{ Args: { "amount": number,"from_order": string,"from_version": number,"reason": string,"to_order": string,"to_version": number }; Returns: Json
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
"my_phone_unconfirmed":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"my_sm_share":
{ Args: { "id": string }; Returns: Record<string, unknown>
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
"outlet_places":
{ Args: { "q"?: string }; Returns: Json
                           },
"outlet_problems":
{ Args: { "o": Omit<Database["public"]['Tables']["outlets"]['Row'], Database["public"]['Tables']["outlets"]['ComputedFields']> }; Returns: (string)[]
                           },
"place_order":
{ Args: { "idem_key": string,"quote_hash": string }; Returns: Json
                           },
"publish_outlet":
{ Args: { "expected_version": number,"id": string }; Returns: Json
                           },
"quote_cart":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"receipt_file":
{ Args: { "file_id": string }; Returns: Json
                           },
"recheck_notification_job":
{ Args: { "job_id": string }; Returns: boolean
                           },
"record_file":
{ Args: { "file_id": string }; Returns: Json
                           },
"record_payment":
{ Args: { "adjustment_reason": string,"bank_checked": boolean,"credits": Json,"customer_message": string,"decision": string,"expected_version": number,"internal_note": string,"invoice_id": string,"manual_reason": string,"order_id": string,"shared_reason": string,"shared_with": (string)[],"similar_reason": string,"similar_to": (string)[] }; Returns: Json
                           },
"record_payout":
{ Args: { "account_typed": Json,"account_version_paid": number,"distributor_id": string,"idem_key": string,"lines": Json,"method": string,"paid_on": string,"phone_called": string,"phone_confirmed": boolean,"reference": string }; Returns: Json
                           },
"record_payout_check":
{ Args: { "matched": number,"note": string,"period_from": string,"period_to": string }; Returns: Json
                           },
"record_refund":
{ Args: { "amount_kobo": number,"close": boolean,"customer_message": string,"expected_version": number,"note": string,"order_id": string,"reason": string,"refund_date": string }; Returns: Json
                           },
"record_sm_payment":
{ Args: { "amount": number,"bank_amount": number,"bank_checked": boolean,"cheque_bank": string,"cheque_number": string,"expected_version": number,"id": string,"manual_payer": string,"manual_reason": string,"manual_statement_line": string,"method": string,"note": string,"received_on": string,"ref": string,"shared_reason": string,"shared_with": (string)[],"similar_reason": string,"similar_to": (string)[] }; Returns: Json
                           },
"record_sm_refund":
{ Args: { "amount": number,"expected_version": number,"id": string,"money_sent_back": boolean,"note": string,"reason": string,"refunded_on": string }; Returns: Json
                           },
"record_sm_return":
{ Args: { "distributor_reason": string,"expected_version": number,"id": string,"line_no": number,"qty": number,"reason": string }; Returns: Json
                           },
"register_distributor":
{ Args: { "profile": Json,"terms_version": string }; Returns: Json
                           },
"remake_sm_invoice_pdf":
{ Args: { "id": string,"reason": string }; Returns: Json
                           },
"remove_admin":
{ Args: { "reason": string,"target": string }; Returns: Json
                           },
"remove_sm_branch":
{ Args: { "expected_version": number,"outlet_id": string,"reason": string }; Returns: Json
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
"reopen_sm_account":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
                           },
"reschedule_delivery":
{ Args: { "customer_note": string,"date": string,"expected_version": number,"order_id": string,"reason": string }; Returns: Json
                           },
"resend_notification":
{ Args: { "confirm_possible_duplicate": boolean,"job_id": string }; Returns: Json
                           },
"restore_forfeited_shares":
{ Args: { "close_event_id": number,"distributor_id": string,"parts": Json,"reason": string,"shown_orders": (string)[] }; Returns: Json
                           },
"restore_unlinked_shares":
{ Args: { "outlet_id": string,"reason": string,"unlink_event_id": number }; Returns: Json
                           },
"save_outlet":
{ Args: { "confirm_not_duplicate": boolean,"expected_version": number,"fields": Json,"id": string,"product_ids": (string)[] }; Returns: Json
                           },
"save_outlet_billing":
{ Args: { "confirm_duplicate": boolean,"expected_version": number,"fields": Json,"head_account_id": string,"outlet_id": string }; Returns: Json
                           },
"save_outlet_town":
{ Args: { "active": boolean,"aliases": (string)[],"expected_version": number,"id": string,"name": string,"state": string }; Returns: Json
                           },
"save_outlet_type":
{ Args: { "expected_version": number,"id": string,"name": string,"retired": boolean,"sort_order": number }; Returns: Json
                           },
"save_sm_account":
{ Args: { "confirm_duplicate": boolean,"expected_version": number,"fields": Json,"id": string }; Returns: Json
                           },
"schedule_delivery":
{ Args: { "customer_note": string,"date": string,"expected_version": number,"order_id": string }; Returns: Json
                           },
"search_outlets":
{ Args: { "area"?: string,"name"?: string,"product"?: string,"q"?: string,"state"?: string,"town"?: string,"type"?: string }; Returns: Json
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
"set_branch_distributor":
{ Args: { "distributor_id": string,"expected_version": number,"outlet_id": string,"reason": string,"shown_forfeit_kobo"?: number }; Returns: Json
                           },
"set_payout_account":
{ Args: { "bank": string,"expected_version": number,"name": string,"number": string }; Returns: Json
                           },
"set_sm_delivery_charge":
{ Args: { "charge": number,"distributor_reason": string,"expected_version": number,"id": string,"part": number,"reason": string }; Returns: Json
                           },
"set_sm_delivery_date":
{ Args: { "date": string,"expected_version": number,"id": string,"reason": string }; Returns: Json
                           },
"save_prices":
{ Args: { "changes": Json,"reason": string }; Returns: Json
                           },
"save_product":
{ Args: { "expected_version": number,"fields": Json,"product_id": string,"reason": string,"sizes": Json }; Returns: Json
                           },
"my_prices":
{ Args: never; Returns: { "price_kobo": number,"variant_id": string }[]
                           },
"approve_distributor_with_prices":
{ Args: { "customer_message": string,"expected_version": number,"id": string,"internal_note": string,"prices": Json }; Returns: Json
                           },
"save_outlet_billing_with_prices":
{ Args: { "confirm_duplicate": boolean,"expected_version": number,"fields": Json,"head_account_id": string,"outlet_id": string,"prices": Json }; Returns: Json
                           },
"admin_sm_prices_used":
{ Args: { "account_id": string,"outlet_id": string }; Returns: Json
                           },
"set_sm_lpo_number":
{ Args: { "expected_version": number,"id": string,"lpo_number": string }; Returns: Json
                           },
"set_sm_price":
{ Args: { "expected_version": number,"price_kobo": number,"variant_id": string }; Returns: Json
                           },
"set_variant_restriction":
{ Args: { "restricted": boolean,"variant_id": string,"zone_id": string }; Returns: Json
                           },
"settle_sm_adjustment":
{ Args: { "expected_version": number,"id": string,"note": string }; Returns: Json
                           },
"settle_sm_order":
{ Args: { "expected_version": number,"id": string,"note": string }; Returns: Json
                           },
"sm_clock":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"sm_invoice_for_pdf":
{ Args: { "id": string }; Returns: Json
                           },
"sm_money":
{ Args: { "id": string }; Returns: Record<string, unknown>
                           },
"sm_receipt_for_pdf":
{ Args: { "id": string }; Returns: Json
                           },
"sm_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"stop_outlet_billing":
{ Args: { "expected_version": number,"outlet_id": string,"reason": string }; Returns: Json
                           },
"submit_payment":
{ Args: { "amount_kobo": number,"bank_ref": string,"file_paths": (string)[],"idem_key": string,"note": string,"order_id": string,"payer": string,"payment_date": string }; Returns: Json
                           },
"trust_distributor_phone":
{ Args: { "check_method": string,"distributor_id": string,"expected_version": number,"phone": string,"reason": string }; Returns: Json
                           },
"undo_sm_delivery":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
                           },
"undo_sm_settlement":
{ Args: { "expected_version": number,"reason": string,"settlement_id": string }; Returns: Json
                           },
"undo_sm_write_off":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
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
                           },
"void_payout":
{ Args: { "expected_version": number,"id": string,"money_not_sent": boolean,"reason": string }; Returns: Json
                           },
"void_payout_outcome":
{ Args: { "expected_version": number,"id": string,"outcome": string,"reason": string }; Returns: Json
                           },
"void_sm_credit_move":
{ Args: { "from_version": number,"move_id": string,"reason": string,"to_version": number }; Returns: Json
                           },
"void_sm_payment":
{ Args: { "expected_version": number,"payment_id": string,"reason": string }; Returns: Json
                           },
"void_sm_refund":
{ Args: { "expected_version": number,"reason": string,"refund_id": string }; Returns: Json
                           },
"void_sm_return":
{ Args: { "expected_version": number,"reason": string,"return_id": string }; Returns: Json
                           },
"write_off_sm_order":
{ Args: { "expected_version": number,"id": string,"reason": string }; Returns: Json
                           },
"admin_unanswered_questions":
{ Args: { "count_only"?: boolean }; Returns: Json
                           },
"answer_unanswered":
{ Args: { "text_key": string }; Returns: Json
                           },
"dismiss_unanswered":
{ Args: { "text_key": string }; Returns: Json
                           },
"dismiss_unanswered_older":
{ Args: { "days": number }; Returns: Json
                           },
"record_unanswered":
{ Args: { "q": string }; Returns: Json
                           },
"save_website_answer":
{ Args: { "expected_version": number | null,"fields": Json,"from_text_key"?: string | null,"id": string }; Returns: Json
                           },
"website_answers":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_help_questions":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"ask_help":
{ Args: { "id": string,"text": string }; Returns: Json
                           },
"close_help_question":
{ Args: { "expected_version": number,"id": string }; Returns: Json
                           },
"help_answers":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_help_questions":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"reply_help_question":
{ Args: { "expected_version": number,"id": string,"reply": string }; Returns: Json
                           },
"save_help_answer":
{ Args: { "expected_version": number | null,"fields": Json,"from_question_id"?: string | null,"id": string }; Returns: Json
                           },
"seen_help_replies":
{ Args: { "shown": Json }; Returns: Json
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
