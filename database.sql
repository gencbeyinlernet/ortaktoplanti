-- Supabase SQL Editor: run once as project owner.
begin;
create schema education;
revoke all on schema education from public, anon, authenticated;
create table education.rooms(id bigint generated always as identity primary key,title text not null,schedule text);
create table education.teachers(id bigint generated always as identity primary key,room bigint references education.rooms not null,name text not null,email text not null,course text not null,photo text not null,unique(room,email),unique(room,id));
create table education.members(room bigint not null,name text not null,email text not null,teacher bigint not null,foreign key(room,teacher) references education.teachers(room,id),primary key(room,email));
create view education.organizer_votes as select t.room,t.id,t.name,count(m.teacher) votes from education.teachers t left join education.members m on t.id=m.teacher group by t.id;
create function public.room_list() returns table(id bigint,title text,schedule text) language sql stable security definer set search_path='' as $$
 select id,title,schedule from education.rooms order by id
$$;
create function public.room_detail(rid bigint) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('teachers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'course',course,'photo',photo) order by name,id) from education.teachers where room=rid),'[]'),'names',coalesce((select jsonb_agg(name order by name) from education.members where room=rid),'[]'))
$$;
create function public.apply_room(rid bigint,person text,mail text,course_name text,picture text,choice bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if person is null or length(trim(person)) not between 2 and 90 or mail is null or length(mail)>254 or mail !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Invalid input'; end if;
 if choice is null then
 if picture is null or length(picture)>400032 or picture !~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/]+=*$' or course_name is null or length(trim(course_name)) not between 1 and 120 then raise exception 'Invalid course'; end if;
 insert into education.teachers(room,name,email,course,photo) values(rid,trim(person),lower(trim(mail)),trim(course_name),picture);
 else
 insert into education.members values(rid,trim(person),lower(trim(mail)),choice);
 end if;
exception when others then raise exception 'Application could not be saved';
end $$;
grant execute on function public.room_list(),public.room_detail(bigint),public.apply_room(bigint,text,text,text,text,bigint) to anon;
commit;
